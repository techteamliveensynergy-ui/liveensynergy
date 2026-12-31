import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { summariseCsv, type AnalysisFigures } from "@/lib/analysis/figures";
import { analysisModel, AnalysisError, isAnalysisConfigured, type AnalysisNarrative } from "@/lib/analysis/narrative";
import { CLOSE_REASON_LABELS, MIN_GROUP, REPORT_FORMAT, type CampaignReportMeta } from "@/lib/analysis/campaign-report";
import { exportColumnHints, loadAllExportRows, loadExportQuestions, responsesHeader, responsesRow, type ExportQuestion, type ExportRow } from "@/lib/survey-export";
import { notifyAdmins } from "@/lib/notifications";
import { buildReportContext } from "./context";
import { buildComparison } from "./comparison";
import { buildAdvancedAnalysis } from "@/lib/analysis/advanced";
import { buildBreakdowns, MIN_PLAYGROUND_GROUP } from "@/lib/analysis/breakdowns";
import { buildDrivers, buildHeatmaps } from "@/lib/analysis/insights";
import { writeCampaignReport } from "./narrative";
import { notifyBrandSurveyDataReady } from "@/lib/brand-survey-notify";
import { generateManualReport, type ManualReport } from "@/lib/analysis/manual-report";
import { logSurveyFailure, resolveSurveyFailure, SERVICE_WAIT_MAX_MS, serviceRetryDelayMs } from "@/lib/survey-failures";

/**
 * The automatic survey report worker (0127). Called by /api/cron/survey-reports
 * (every 15 minutes via pg_cron) and kicked with after() when an admin closes
 * or completes a campaign, archives a survey or presses "Generate report now".
 *
 *   detect_closed_surveys()  → a job per newly closed survey
 *   claim_survey_report_job() → the next ready job (held responses: waits ≤ 48 h)
 *   build the inputs          → responses.csv (passed only) + context.json
 *   figures in code           → measurement, demographics, per question,
 *                               before/after for a post-event survey
 *   the write-up (AI)         → fixed Campaign Performance Report sections,
 *                               from 1 passed response up
 *   save as a DRAFT           → admins notified; nothing reaches the brand
 *                               until an admin publishes it (0115)
 *
 * An AI failure saves the figures and retries the write-up later: up to 3
 * attempts, or until the service is back (≤ 14 days) when OpenAI itself is the
 * problem (0146). Hand-made reports that failed are retried here too. Every
 * failure goes to survey_failures; the admins are told when a wait starts and
 * once the job has finished either way.
 */

type Job = {
  id: string;
  template_id: string;
  campaign_id: string | null;
  close_reason: string;
  closed_at: string;
  requested_by: string | null;
  attempts: number;
  report_id: string | null;
  waiting_since: string | null;
  service_failures: number;
};

type Template = {
  id: string;
  title: string;
  kind: "pre_event" | "post_event";
  published_at: string | null;
  campaign_id: string | null;
};

const MAX_ATTEMPTS = 3;
const DEMOGRAPHIC_HEADERS = new Set(["age band", "gender", "country", "income band"]);

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "survey";

function csvOf(questions: ExportQuestion[], rows: ExportRow[]): string {
  return responsesHeader(questions) + rows.map((r) => responsesRow(r, questions)).join("");
}

async function passedRows(service: SupabaseClient, templateId: string) {
  const rows = await loadAllExportRows(service, templateId);
  return {
    passed: rows.filter((r) => r.quality_status === "pass"),
    held: rows.filter((r) => r.quality_status === "pending" || r.quality_status === "review").length,
  };
}

/** The pre-event survey to compare a post-event one with: same campaign, latest published. */
async function preEventFigures(service: SupabaseClient, campaignId: string) {
  const { data: pre } = await service
    .from("survey_templates")
    .select("id, title")
    .eq("campaign_id", campaignId)
    .eq("kind", "pre_event")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string; title: string }>();
  if (!pre) return null;
  const [questions, { passed }] = await Promise.all([loadExportQuestions(service, pre.id), passedRows(service, pre.id)]);
  if (passed.length === 0) return null;
  return { title: pre.title, figures: summariseCsv(csvOf(questions, passed), exportColumnHints(questions)) };
}

async function finishJob(service: SupabaseClient, jobId: string, patch: Record<string, unknown>) {
  const { error } = await service.from("survey_report_jobs").update(patch).eq("id", jobId);
  if (error) console.error("[survey-reports] job update failed", jobId, error.message);
}

async function tellAdmins(
  service: SupabaseClient,
  vars: { survey_title: string; campaign_reference: string; outcome: string; detail: string },
  link: string,
) {
  await notifyAdmins({ eventKey: "admin.survey_report_ready", link, variables: vars }, { client: service });
}

export async function processSurveyReportJob(service: SupabaseClient, job: Job): Promise<string> {
  const { data: template } = await service
    .from("survey_templates")
    .select("id, title, kind, published_at, campaign_id")
    .eq("id", job.template_id)
    .maybeSingle<Template>();
  if (!template) {
    await finishJob(service, job.id, { status: "skipped", outcome: "empty", finished_at: new Date().toISOString(), last_error: "Survey no longer exists." });
    return "missing";
  }
  const { data: campaignRow } = template.campaign_id
    ? await service.from("campaigns").select("reference").eq("id", template.campaign_id).maybeSingle<{ reference: string }>()
    : { data: null };
  const reference = campaignRow?.reference ?? "no campaign";

  // The survey closed, so its brand can now see the results and download the
  // anonymised data (0138) — tell them once. ("Generate report now" on an
  // open survey isn't a close, so it doesn't.)
  if (job.close_reason !== "manual") await notifyBrandSurveyDataReady(service, template.id);
  const kindLabel = template.kind === "pre_event" ? "pre-event" : "post-event";

  const questions = await loadExportQuestions(service, template.id);
  const { passed, held } = await passedRows(service, template.id);

  if (passed.length === 0) {
    await finishJob(service, job.id, { status: "skipped", outcome: "empty", finished_at: new Date().toISOString() });
    await tellAdmins(
      service,
      {
        survey_title: template.title,
        campaign_reference: reference,
        outcome: "it had no passed responses, so there is no report",
        detail: held > 0
          ? `${held} response${held === 1 ? " is" : "s are"} still held for review. Pass them on the survey's results page, then press “Generate report now”.`
          : "Nothing was generated.",
      },
      `/dashboard/admin/surveys/${template.id}/results`,
    );
    return "empty";
  }

  // Input 1: the anonymised CSV — the same file as the admin download, passed only.
  const csv = csvOf(questions, passed);
  const figures: AnalysisFigures = summariseCsv(csv, exportColumnHints(questions));
  const demographic = figures.columns.filter((c) => DEMOGRAPHIC_HEADERS.has(c.name.toLowerCase())).map((c) => c.id);

  // Cross-question and demographic splits, shown on the report page. Groups go
  // down to 2 for the team; the brand's copy hides any under 5.
  figures.demographic = demographic;
  figures.breakdowns = buildBreakdowns(csv, figures, demographic, MIN_PLAYGROUND_GROUP);
  figures.drivers = buildDrivers(csv, figures);
  figures.heatmaps = buildHeatmaps(csv, figures, demographic, MIN_PLAYGROUND_GROUP);

  // Before/after for a post-event survey.
  const pre = template.kind === "post_event" && template.campaign_id ? await preEventFigures(service, template.campaign_id) : null;
  const comparison = pre ? buildComparison(pre.title, pre.figures, figures) : null;

  // Input 2: context.json.
  const { context } = await buildReportContext(service, {
    template,
    questions,
    closedAt: job.closed_at,
    closeReason: job.close_reason,
    passed: passed.length,
    held,
    pre: pre && comparison ? { title: pre.title, passed: pre.figures.rows, matched: comparison.items.length } : null,
  });

  const notes: string[] = ["Only responses that passed our quality check are included."];
  if (held > 0) notes.push(`${held} response${held === 1 ? " was" : "s were"} still under review when this report was made and ${held === 1 ? "is" : "are"} not included.`);
  if (context.survey.responses.rejected > 0) {
    notes.push(`${context.survey.responses.rejected} response${context.survey.responses.rejected === 1 ? " was" : "s were"} rejected by the quality check and left out.`);
  }
  if (passed.length < 30) notes.push(`Based on ${passed.length} responses — treat the findings as indicative.`);
  if (comparison) notes.push("The before/after comparison sets two groups of respondents side by side; they are not the same people tracked over time.");

  const times = passed.map((r) => r.submitted_at).sort();
  const meta: CampaignReportMeta = {
    format: REPORT_FORMAT,
    cover: {
      brand: context.brand?.name ?? null,
      campaign: context.campaign?.title ?? null,
      campaign_reference: context.campaign?.reference ?? null,
      event: context.event?.name ?? null,
      event_date: context.event?.date ?? null,
      venue: [context.event?.venue, context.event?.location].filter(Boolean).join(", ") || null,
      survey_title: template.title,
      survey_kind: template.kind,
      first_response: times[0] ?? null,
      last_response: times[times.length - 1] ?? null,
      closed_at: job.closed_at,
      close_reason: job.close_reason,
    },
    measurement: context.measurement,
    comparison,
    demographic_columns: demographic,
    notes,
    advanced: buildAdvancedAnalysis(csv, figures, demographic, times),
  };
  figures.report = meta;

  // The write-up: however few answered (31 Dec), and only if the AI is set up.
  // Publishing to the brand still needs 5 (admin_share_analysis_report).
  let narrative: AnalysisNarrative | null = null;
  let error: string | null = null;
  let retryAi = false;
  let serviceDown = false;
  let nextTry: string | null = null;
  const waitingSince = job.waiting_since ?? new Date().toISOString();
  const failureKey = `job:${job.id}`;
  if (passed.length === 0) {
    error = "No passed responses, so there is nothing to analyse.";
  } else if (!isAnalysisConfigured()) {
    error = "OpenAI isn't set up yet (OPENAI_API_KEY), so this report has the figures only.";
  } else {
    try {
      narrative = await writeCampaignReport(context, figures, meta);
    } catch (err) {
      serviceDown = err instanceof AnalysisError && err.service;
      retryAi = serviceDown
        ? Date.now() - new Date(waitingSince).getTime() < SERVICE_WAIT_MAX_MS
        : job.attempts < MAX_ATTEMPTS;
      if (retryAi) {
        const delay = serviceDown
          ? serviceRetryDelayMs(job.service_failures + 1, err instanceof AnalysisError && err.timedOut)
          : 60 * 60 * 1000;
        nextTry = new Date(Date.now() + delay).toISOString();
      }
      error =
        err instanceof AnalysisError
          ? `${err.message} The figures are below.${retryAi ? " Generating will be retried automatically." : ""}`
          : `The AI analysis didn't finish generating, so this report has the figures only.${retryAi ? " It will be retried automatically." : ""}`;
      if (!(err instanceof AnalysisError)) console.error("[survey-reports] narrative failed", err);
    }
  }

  // Save (or, on a retry, update) the draft report and its inputs. A report
  // already published to the brand is left alone: the retry becomes a new
  // draft, so nothing reaches the brand unreviewed.
  let reportId = job.report_id;
  if (reportId) {
    const { data: existing } = await service
      .from("analysis_reports")
      .select("shared_with_brand_at")
      .eq("id", reportId)
      .maybeSingle<{ shared_with_brand_at: string | null }>();
    if (!existing || existing.shared_with_brand_at) reportId = null;
  }
  const { count: previous } = await service
    .from("analysis_reports")
    .select("id", { count: "exact", head: true })
    .eq("survey_template_id", template.id)
    .eq("source", "auto");
  const version = reportId ? null : (previous ?? 0) + 1;
  const base = context.campaign?.title ?? template.title;
  const fields = {
    row_count: passed.length,
    dropped_columns: figures.dropped,
    figures,
    narrative,
    model: narrative ? analysisModel() : null,
    status: narrative ? "complete" : "figures_only",
    error,
  };

  if (reportId) {
    const { error: upErr } = await service.from("analysis_reports").update(fields).eq("id", reportId);
    if (upErr) throw new Error(`report update: ${upErr.message}`);
  } else {
    const { data: row, error: insErr } = await service
      .from("analysis_reports")
      .insert({
        ...fields,
        title: `${base} — ${kindLabel} survey report${version && version > 1 ? ` (v${version})` : ""}`.slice(0, 200),
        campaign_id: template.campaign_id,
        source: "auto",
        survey_template_id: template.id,
        report_version: version,
        format: REPORT_FORMAT,
        source_filename: `${slug(template.title)}-responses.csv`,
        created_by: job.requested_by,
      })
      .select("id")
      .single<{ id: string }>();
    if (insErr || !row) throw new Error(`report insert: ${insErr?.message ?? "no row"}`);
    reportId = row.id;
  }
  const { error: inputsErr } = await service
    .from("analysis_report_inputs")
    .upsert({ report_id: reportId, context, responses_csv: csv, csv_rows: passed.length });
  if (inputsErr) console.error("[survey-reports] inputs save failed", inputsErr.message);

  // Compliance & audit (0060): survey data left the platform for the AI call.
  await service.from("admin_audit_log").insert({
    actor_id: job.requested_by,
    action: "survey_report.generate",
    target_type: "analysis_report",
    target_id: reportId,
    detail: {
      job_id: job.id,
      template_id: template.id,
      rows: passed.length,
      held,
      sent_to_openai: Boolean(narrative),
      model: narrative ? analysisModel() : null,
      close_reason: job.close_reason,
    },
  });

  const outcome = narrative ? "report" : passed.length === 0 ? "too_few" : "figures_only";
  if (narrative) {
    await resolveSurveyFailure(service, failureKey);
  } else if (retryAi || outcome === "figures_only") {
    await logSurveyFailure(service, {
      key: failureKey,
      source: "report",
      label: `${base} — ${kindLabel} survey report`,
      message: error ?? "The report didn't finish generating.",
      templateId: template.id,
      reportId,
      isService: serviceDown,
      nextRetryAt: nextTry,
      gaveUp: !retryAi,
    });
  }
  if (retryAi) {
    // Figures saved; try the write-up again later. Waiting for the service to
    // come back doesn't use up one of the job's attempts.
    await finishJob(service, job.id, {
      status: "queued",
      report_id: reportId,
      outcome,
      last_error: error,
      not_before: nextTry,
      ...(serviceDown
        ? { waiting_since: waitingSince, service_failures: job.service_failures + 1, attempts: job.attempts - 1 }
        : {}),
    });
    if (serviceDown && job.service_failures === 0) {
      await tellAdmins(
        service,
        {
          survey_title: template.title,
          campaign_reference: reference,
          outcome: "its report has the figures, but the AI service isn't available",
          detail: `${error ?? ""} We'll keep trying and tell you when it's ready.`,
        },
        `/dashboard/admin/reports/analysis/${reportId}`,
      );
    }
    return serviceDown ? "waiting" : "retry";
  }
  await finishJob(service, job.id, {
    status: "done",
    report_id: reportId,
    outcome,
    last_error: narrative ? null : error,
    waiting_since: null,
    service_failures: 0,
    finished_at: new Date().toISOString(),
  });

  const why = CLOSE_REASON_LABELS[job.close_reason] ?? job.close_reason;
  await tellAdmins(
    service,
    {
      survey_title: template.title,
      campaign_reference: reference,
      outcome:
        outcome === "report"
          ? `${why}, and its Campaign Performance Report is ready to review`
          : outcome === "too_few"
            ? `${why}, but only ${passed.length} response${passed.length === 1 ? "" : "s"} passed, so the report has the figures without a generated analysis`
            : `${why}; the report has the figures, but the AI analysis couldn't be generated`,
      detail:
        outcome === "report"
          ? passed.length < MIN_GROUP
            ? `${passed.length} passed response${passed.length === 1 ? "" : "s"}, so treat it as early signs. It can't be published to the brand yet: that needs ${MIN_GROUP}.`
            : `${passed.length} passed responses. Read it through, then publish it to ${context.brand?.name ?? "the brand"} from the report page.`
          : (error ?? ""),
    },
    `/dashboard/admin/reports/analysis/${reportId}`,
  );
  return outcome;
}

/** The AI answered, so bring everything that was waiting for it forward. */
async function releaseWaiting(service: SupabaseClient) {
  const now = new Date().toISOString();
  const [jobs, reports] = await Promise.all([
    service.from("survey_report_jobs").update({ not_before: now }).eq("status", "queued").not("waiting_since", "is", null).gt("not_before", now),
    service.from("analysis_reports").update({ retry_at: now }).not("waiting_since", "is", null).gt("retry_at", now),
  ]);
  const error = jobs.error ?? reports.error;
  if (error) console.error("[survey-reports] releasing waiting jobs failed", error.message);
}

/** Retry one hand-made report that failed earlier (0146); null when none is due. */
async function retryManualReport(service: SupabaseClient): Promise<{ job: string; outcome: string } | null> {
  const { data, error } = await service.rpc("claim_analysis_report_retry");
  if (error) {
    console.error("[survey-reports] claim retry failed", error.message);
    return null;
  }
  const report = ((data ?? []) as (ManualReport & { created_by: string | null })[])[0];
  if (!report) return null;
  let outcome = "failed";
  try {
    outcome = await generateManualReport(service, report);
  } catch (err) {
    // Still marked "generating": it is claimed again in 15 minutes.
    console.error("[survey-reports] manual retry failed", report.id, err);
  }
  await service.from("admin_audit_log").insert({
    actor_id: report.created_by,
    action: "analysis.retry",
    target_type: "analysis_report",
    target_id: report.id,
    detail: { outcome, sent_to_openai: true },
  });
  return { job: report.id, outcome };
}

/**
 * Detect closes, then work through ready jobs until the time budget is used.
 * One AI call can take a few minutes, so a new job only starts with 4 minutes
 * of budget left; anything else waits for the next run.
 */
export async function runSurveyReportWorker(
  service: SupabaseClient,
  budgetMs = 280_000,
): Promise<{ detected: number; processed: { job: string; outcome: string }[] }> {
  const started = Date.now();
  const { data: detected, error: detectErr } = await service.rpc("detect_closed_surveys");
  if (detectErr) console.error("[survey-reports] detect failed", detectErr.message);

  const processed: { job: string; outcome: string }[] = [];
  while (Date.now() - started < budgetMs - 240_000 || processed.length === 0) {
    const { data, error } = await service.rpc("claim_survey_report_job");
    if (error) {
      console.error("[survey-reports] claim failed", error.message);
      break;
    }
    const job = ((data ?? []) as Job[])[0];
    if (!job) {
      const retried = await retryManualReport(service);
      if (!retried) break;
      processed.push(retried);
      if (retried.outcome === "report") await releaseWaiting(service);
      // The service is down: the rest would only fail the same way.
      if (retried.outcome === "waiting") break;
      continue;
    }
    try {
      const outcome = await processSurveyReportJob(service, job);
      processed.push({ job: job.id, outcome });
      if (outcome === "report") await releaseWaiting(service);
      if (outcome === "waiting") break;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[survey-reports] job failed", job.id, message);
      const giveUp = job.attempts >= MAX_ATTEMPTS;
      const nextTry = giveUp ? null : new Date(Date.now() + 30 * 60 * 1000 * job.attempts).toISOString();
      await finishJob(service, job.id, giveUp
        ? { status: "failed", last_error: message.slice(0, 1000), finished_at: new Date().toISOString() }
        : { status: "queued", last_error: message.slice(0, 1000), not_before: nextTry });
      processed.push({ job: job.id, outcome: giveUp ? "failed" : "retry" });
      const { data: t } = await service.from("survey_templates").select("title").eq("id", job.template_id).maybeSingle<{ title: string }>();
      await logSurveyFailure(service, {
        key: `job:${job.id}`,
        source: "report",
        label: t?.title ?? "Survey report",
        message,
        templateId: job.template_id,
        reportId: job.report_id,
        nextRetryAt: nextTry,
        gaveUp: giveUp,
      });
      if (giveUp) {
        const { data: c } = job.campaign_id
          ? await service.from("campaigns").select("reference").eq("id", job.campaign_id).maybeSingle<{ reference: string }>()
          : { data: null };
        await tellAdmins(
          service,
          {
            survey_title: t?.title ?? "A survey",
            campaign_reference: c?.reference ?? "no campaign",
            outcome: "its report couldn't be generated after three tries",
            detail: `${message.slice(0, 300)} You can try again with “Generate report now” on the survey's results page.`,
          },
          `/dashboard/admin/surveys/${job.template_id}/results`,
        );
      }
    }
    if (Date.now() - started > budgetMs - 240_000) break;
  }
  return { detected: typeof detected === "number" ? detected : 0, processed };
}
