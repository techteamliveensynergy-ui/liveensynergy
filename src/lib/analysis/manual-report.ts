import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CAMPAIGN_COLUMNS } from "@/lib/campaign-columns";
import { campaignTitle } from "@/lib/campaign-requests";
import { notifyAdmins } from "@/lib/notifications";
import { logSurveyFailure, resolveSurveyFailure, SERVICE_WAIT_MAX_MS, serviceRetryDelayMs } from "@/lib/survey-failures";
import type { Campaign } from "@/lib/types";
import type { AnalysisFigures } from "./figures";
import { analysisModel, AnalysisError, writeNarrative, type AnalysisContext, type AnalysisNarrative } from "./narrative";

/** Tries for a failure that isn't the service being down. */
const MAX_ATTEMPTS = 3;

/** The campaign details the write-up is given; null when the campaign doesn't exist. */
export async function loadAnalysisContext(
  client: SupabaseClient,
  campaignId: string | null,
  instructions: string | null,
): Promise<AnalysisContext | null> {
  const context: AnalysisContext = {
    campaign: null,
    brand: null,
    event: null,
    eventDate: null,
    audience: null,
    objectives: null,
    instructions,
  };
  if (!campaignId) return context;
  const [{ data: c }, { data: ev }] = await Promise.all([
    // Explicit columns: the package margin is the platform's own figure and
    // has no business in an AI prompt (#45).
    client
      .from("campaigns")
      .select(`${CAMPAIGN_COLUMNS}, brands(brand_name)`)
      .eq("id", campaignId)
      .maybeSingle<Campaign & { brands: { brand_name: string } | null }>(),
    client
      .from("sponsored_events")
      .select("name, event_date, location")
      .eq("campaign_id", campaignId)
      .in("status", ["confirmed", "completed"])
      .limit(1)
      .maybeSingle<{ name: string; event_date: string | null; location: string | null }>(),
  ]);
  if (!c) return null;
  context.campaign = campaignTitle(c, c.reference);
  context.brand = c.brands?.brand_name ?? null;
  context.event = ev ? [ev.name, ev.location].filter(Boolean).join(", ") : null;
  context.eventDate = ev?.event_date ?? null;
  context.objectives = [c.description, c.expected_outcomes].filter(Boolean).join("\n\n").slice(0, 2000) || null;
  return context;
}

export interface ManualReport {
  id: string;
  title: string;
  campaign_id: string | null;
  instructions: string | null;
  figures: AnalysisFigures;
  attempts: number;
  service_failures: number;
  waiting_since: string | null;
}

/**
 * Write (or retry) a hand-made report's analysis and save the result (0132,
 * 0146). A failure is logged and, when it's worth it, given a retry time that
 * the survey report worker picks up. Admins hear about the first failure, the
 * recovery and giving up — not every try in between.
 */
export async function generateManualReport(
  client: SupabaseClient,
  report: ManualReport,
): Promise<"report" | "waiting" | "retry" | "failed"> {
  const key = `analysis:${report.id}`;
  let narrative: AnalysisNarrative | null = null;
  let failure: unknown = null;
  try {
    const context = await loadAnalysisContext(client, report.campaign_id, report.instructions);
    if (!context) throw new AnalysisError("This report's campaign no longer exists.");
    narrative = await writeNarrative(context, report.figures);
  } catch (err) {
    failure = err;
    if (!(err instanceof AnalysisError)) console.error("[analysis] narrative failed", err);
  }

  if (narrative) {
    const { error } = await client
      .from("analysis_reports")
      .update({
        narrative,
        model: analysisModel(),
        status: "complete",
        error: null,
        retry_at: null,
        waiting_since: null,
        service_failures: 0,
      })
      .eq("id", report.id);
    if (error) throw new Error(`saving the write-up: ${error.message}`);
    await resolveSurveyFailure(client, key);
    await tellAdmins(client, report, "the report is ready to read",
      `It covers ${report.figures.rows.toLocaleString("en-GB")} responses. Read it through before publishing it to the brand.`);
    return "report";
  }

  const service = failure instanceof AnalysisError && failure.service;
  const waitingSince = report.waiting_since ?? new Date().toISOString();
  const failures = report.service_failures + (service ? 1 : 0);
  const willRetry = service
    ? Date.now() - new Date(waitingSince).getTime() < SERVICE_WAIT_MAX_MS
    : report.attempts < MAX_ATTEMPTS;
  const retryAt = willRetry
    ? new Date(
        Date.now() +
          serviceRetryDelayMs(service ? failures : report.attempts, failure instanceof AnalysisError && failure.timedOut),
      ).toISOString()
    : null;
  const reason = failure instanceof AnalysisError ? failure.message : "The AI analysis didn't finish generating.";
  const { error: updateError } = await client
    .from("analysis_reports")
    .update({
      status: "figures_only",
      error: `${reason} The figures are below.${willRetry ? " It will be retried automatically." : ""}`,
      retry_at: retryAt,
      waiting_since: service ? waitingSince : report.waiting_since,
      service_failures: failures,
      // Waiting for a service to come back doesn't use up the report's own tries.
      attempts: service ? Math.max(0, report.attempts - 1) : report.attempts,
    })
    .eq("id", report.id);
  if (updateError) console.error("[analysis] saving the failure failed", report.id, updateError.message);
  await logSurveyFailure(client, {
    key,
    source: "analysis",
    label: report.title,
    message: reason,
    reportId: report.id,
    isService: service,
    nextRetryAt: retryAt,
    gaveUp: !willRetry,
  });
  const first = service ? failures === 1 : report.attempts <= 1;
  if (first || !willRetry) {
    await tellAdmins(client, report, "only the figures could be saved",
      `${reason} ${willRetry ? "We'll keep trying and tell you when it's ready." : "Open it and press “Retry now” to try again."}`);
  }
  return service && willRetry ? "waiting" : willRetry ? "retry" : "failed";
}

async function tellAdmins(client: SupabaseClient, report: ManualReport, outcome: string, detail: string) {
  await notifyAdmins(
    {
      eventKey: "admin.analysis_report_ready",
      link: `/dashboard/admin/reports/analysis/${report.id}`,
      variables: { report_title: report.title, outcome, detail },
    },
    { client },
  );
}
