"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/profile";
import { ANALYSIS_MAX_BYTES, summariseCsv, type AnalysisFigures } from "@/lib/analysis/figures";
import { MIN_PLAYGROUND_GROUP, withBreakdowns } from "@/lib/analysis/breakdowns";
import { generateManualReport, loadAnalysisContext } from "@/lib/analysis/manual-report";
import { isAnalysisConfigured } from "@/lib/analysis/narrative";
import { createServiceClient } from "@/lib/supabase/service";
import { kickSurveyReports } from "@/lib/survey-reports/kick";

export interface AnalysisState {
  error?: string;
}

/**
 * Builds one playground report (14 Oct standup): parse + summarise the CSV in
 * code, add the campaign's context, save it straight away with its figures,
 * then ask OpenAI for the write-up in the background (0132, client 30 Nov: "it
 * took a long time") — the admin lands on the report at once and every admin
 * is told when it's ready, in-app and by email, with a link to it. The raw file
 * is never stored. If OpenAI isn't configured or fails, the report keeps its
 * figures and says why, so the upload is never wasted.
 */
export async function createAnalysisReport(_prev: AnalysisState, formData: FormData): Promise<AnalysisState> {
  const { supabase } = await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file to analyse." };
  if (file.size > ANALYSIS_MAX_BYTES) return { error: "That file is over 4 MB — export fewer columns or split it." };
  if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") return { error: "Upload a .csv file." };

  const campaignId = String(formData.get("campaign_id") ?? "").trim() || null;
  const instructions = String(formData.get("instructions") ?? "").trim().slice(0, 2000) || null;

  // AI calls cost money: 20 reports an hour per admin is plenty.
  const { data: allowed } = await supabase.rpc("rate_limit_hit", {
    p_action: "analysis.create",
    p_window_seconds: 3600,
    p_max: 20,
  });
  if (allowed === false) return { error: "That's a lot of reports in an hour — try again shortly." };

  let figures: AnalysisFigures;
  try {
    const csv = await file.text();
    figures = withBreakdowns(csv, summariseCsv(csv), { minGroup: MIN_PLAYGROUND_GROUP });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "The file couldn't be read as CSV." };
  }
  if (figures.columns.length === 0) {
    return { error: "No survey questions found in that file once personal and bookkeeping columns were removed." };
  }

  const context = await loadAnalysisContext(supabase, campaignId, instructions);
  if (!context) return { error: "That campaign wasn't found." };

  const aiReady = isAnalysisConfigured();
  const title =
    String(formData.get("title") ?? "").trim().slice(0, 200) ||
    (context.campaign ? `${context.campaign} — survey analysis` : file.name.replace(/\.csv$/i, ""));

  // Saved now, with the figures; the write-up follows in the background.
  const { data: row, error: insertError } = await supabase
    .from("analysis_reports")
    .insert({
      title,
      campaign_id: campaignId,
      source_filename: file.name.slice(0, 255),
      row_count: figures.rows,
      dropped_columns: figures.dropped,
      instructions,
      figures,
      narrative: null,
      model: null,
      status: aiReady ? "generating" : "figures_only",
      attempts: aiReady ? 1 : 0,
      error: aiReady ? null : "OpenAI isn't set up yet (OPENAI_API_KEY), so this report has the figures only.",
    })
    .select("id")
    .single<{ id: string }>();
  if (insertError || !row) return { error: insertError?.message ?? "The report couldn't be saved." };
  const reportId = row.id;

  if (aiReady) {
    after(async () => {
      // The service client also writes the failure log and queues a retry
      // (0146); without its key the report still gets its one try.
      try {
        await generateManualReport(createServiceClient() ?? supabase, {
          id: reportId,
          title,
          campaign_id: campaignId,
          instructions,
          figures,
          attempts: 1,
          service_failures: 0,
          waiting_since: null,
        });
      } catch (err) {
        // Left as "generating": the survey report worker picks it up again.
        console.error("[analysis] report failed", reportId, err);
      }

      // Compliance & audit (0060): survey data left the platform for the AI call.
      await supabase.rpc("log_admin_action", {
        p_action: "analysis.create",
        p_target_type: "analysis_report",
        p_target_id: reportId,
        p_detail: { rows: figures.rows, dropped_columns: figures.dropped, sent_to_openai: true, campaign_id: campaignId },
      });
    });
  } else {
    await supabase.rpc("log_admin_action", {
      p_action: "analysis.create",
      p_target_type: "analysis_report",
      p_target_id: reportId,
      p_detail: { rows: figures.rows, dropped_columns: figures.dropped, sent_to_openai: false, campaign_id: campaignId },
    });
  }

  revalidatePath("/dashboard/admin/reports/analysis");
  redirect(`/dashboard/admin/reports/analysis/${row.id}`);
}

/** "Retry now" (0146): try a report's analysis again without waiting for its next turn. */
export async function retryAnalysisReport(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("report_id") ?? "");
  if (!id) return;
  const { data, error } = await supabase.rpc("retry_report_now", { p_report_id: id });
  if (error) console.error("[analysis] retry failed", id, error.message);
  const result = error ? "error" : String(data);
  if (result === "queued") kickSurveyReports();
  revalidatePath(`/dashboard/admin/reports/analysis/${id}`);
  revalidatePath("/dashboard/admin/reports/analysis");
  redirect(`/dashboard/admin/reports/analysis/${id}?retry=${encodeURIComponent(result)}`);
}

export async function deleteAnalysisReport(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await supabase.from("analysis_reports").delete().eq("id", id);
  revalidatePath("/dashboard/admin/reports/analysis");
  redirect("/dashboard/admin/reports/analysis");
}

/**
 * Publish this report to its campaign's brand, or take it back (0115). The
 * database refuses a report with no campaign or under 5 responses, and tells
 * the brand once when it is first published.
 */
export async function shareAnalysisReport(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const share = formData.get("share") === "1";
  if (!id) return;
  const { error } = await supabase.rpc("admin_share_analysis_report", { p_report_id: id, p_share: share });
  revalidatePath(`/dashboard/admin/reports/analysis/${id}`);
  revalidatePath("/dashboard/admin/reports/analysis");
  if (error) redirect(`/dashboard/admin/reports/analysis/${id}?share_error=${encodeURIComponent(error.message)}`);
  redirect(`/dashboard/admin/reports/analysis/${id}?shared=${share ? "1" : "0"}`);
}
