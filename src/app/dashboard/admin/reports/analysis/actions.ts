"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { notifyAdmins } from "@/lib/notifications";
import { requireAdmin } from "@/lib/profile";
import { ANALYSIS_MAX_BYTES, summariseCsv, type AnalysisFigures } from "@/lib/analysis/figures";
import {
  analysisModel,
  AnalysisError,
  isAnalysisConfigured,
  writeNarrative,
  type AnalysisContext,
  type AnalysisNarrative,
} from "@/lib/analysis/narrative";
import { campaignTitle } from "@/lib/campaign-requests";
import type { Campaign } from "@/lib/types";
import { CAMPAIGN_COLUMNS } from "@/lib/campaign-columns";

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
    figures = summariseCsv(await file.text());
  } catch (err) {
    return { error: err instanceof Error ? err.message : "The file couldn't be read as CSV." };
  }
  if (figures.columns.length === 0) {
    return { error: "No survey questions found in that file once personal and bookkeeping columns were removed." };
  }

  const context: AnalysisContext = {
    campaign: null,
    brand: null,
    event: null,
    eventDate: null,
    audience: null,
    objectives: null,
    instructions,
  };
  if (campaignId) {
    const [{ data: c }, { data: ev }] = await Promise.all([
      // Explicit columns: the package margin is the platform's own figure and
      // has no business in an AI prompt (#45).
      supabase
        .from("campaigns")
        .select(`${CAMPAIGN_COLUMNS}, brands(brand_name)`)
        .eq("id", campaignId)
        .maybeSingle<Campaign & { brands: { brand_name: string } | null }>(),
      supabase
        .from("sponsored_events")
        .select("name, event_date, location")
        .eq("campaign_id", campaignId)
        .in("status", ["confirmed", "completed"])
        .limit(1)
        .maybeSingle<{ name: string; event_date: string | null; location: string | null }>(),
    ]);
    if (!c) return { error: "That campaign wasn't found." };
    context.campaign = campaignTitle(c, c.reference);
    context.brand = c.brands?.brand_name ?? null;
    context.event = ev ? [ev.name, ev.location].filter(Boolean).join(", ") : null;
    context.eventDate = ev?.event_date ?? null;
    context.objectives = [c.description, c.expected_outcomes].filter(Boolean).join("\n\n").slice(0, 2000) || null;
  }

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
      error: aiReady ? null : "OpenAI isn't set up yet (OPENAI_API_KEY), so this report has the figures only.",
    })
    .select("id")
    .single<{ id: string }>();
  if (insertError || !row) return { error: insertError?.message ?? "The report couldn't be saved." };
  const reportId = row.id;

  if (aiReady) {
    after(async () => {
      let narrative: AnalysisNarrative | null = null;
      let error: string | null = null;
      try {
        narrative = await writeNarrative(context, figures);
      } catch (err) {
        error =
          err instanceof AnalysisError
            ? `${err.message} The figures are below.`
            : "The AI analysis didn't complete, so this report has the figures only.";
        if (!(err instanceof AnalysisError)) console.error("[analysis] narrative failed", err);
      }
      const { error: updateError } = await supabase
        .from("analysis_reports")
        .update({
          narrative,
          model: narrative ? analysisModel() : null,
          status: narrative ? "complete" : "figures_only",
          error,
        })
        .eq("id", reportId);
      if (updateError) console.error("[analysis] saving the write-up failed", reportId, updateError.message);

      // Compliance & audit (0060): survey data left the platform for the AI call.
      await supabase.rpc("log_admin_action", {
        p_action: "analysis.create",
        p_target_type: "analysis_report",
        p_target_id: reportId,
        p_detail: { rows: figures.rows, dropped_columns: figures.dropped, sent_to_openai: true, campaign_id: campaignId },
      });

      await notifyAdmins(
        {
          eventKey: "admin.analysis_report_ready",
          link: `/dashboard/admin/reports/analysis/${reportId}`,
          variables: {
            report_title: title,
            outcome: narrative ? "the report is ready to read" : "only the figures could be saved",
            detail: narrative
              ? `It covers ${figures.rows.toLocaleString("en-GB")} responses. Read it through before publishing it to the brand.`
              : (error ?? "The report didn't finish generating."),
          },
        },
        { client: supabase },
      );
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
