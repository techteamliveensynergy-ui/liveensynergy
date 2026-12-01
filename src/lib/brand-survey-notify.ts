import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notify } from "@/lib/notifications";

const MIN_PASSED = 5;

/**
 * Tell the campaign's brand its survey data is ready (0138,
 * `brand.survey_data_ready`) — once per survey (`brand_notified_at`), and only
 * from 5 passed responses, below which the brand still sees nothing. Called
 * when the survey closes (the report worker, service client) and when an admin
 * shares it early (admin client). Never throws.
 */
export async function notifyBrandSurveyDataReady(client: SupabaseClient, templateId: string): Promise<void> {
  try {
    const { data: t } = await client
      .from("survey_templates")
      .select("id, title, campaign_id, brand_notified_at")
      .eq("id", templateId)
      .maybeSingle<{ id: string; title: string; campaign_id: string | null; brand_notified_at: string | null }>();
    if (!t?.campaign_id || t.brand_notified_at) return;

    const { count } = await client
      .from("survey_responses")
      .select("id", { count: "exact", head: true })
      .eq("template_id", templateId)
      .eq("quality_status", "pass");
    if ((count ?? 0) < MIN_PASSED) return;

    const { data: c } = await client
      .from("campaigns")
      .select("reference, brands(profile_id)")
      .eq("id", t.campaign_id)
      .maybeSingle<{ reference: string; brands: { profile_id: string } | null }>();
    const brandProfile = c?.brands?.profile_id;
    if (!brandProfile) return;

    // Claim the "notified" stamp first, so two callers can't both send it.
    const { data: claimed } = await client
      .from("survey_templates")
      .update({ brand_notified_at: new Date().toISOString() })
      .eq("id", templateId)
      .is("brand_notified_at", null)
      .select("id");
    if (!claimed?.length) return;

    await notify(
      {
        eventKey: "brand.survey_data_ready",
        recipientProfileId: brandProfile,
        link: `/dashboard/survey-results/${templateId}`,
        variables: { survey_title: t.title, campaign_reference: c?.reference ?? "your campaign" },
      },
      { client },
    );
  } catch (e) {
    console.error("[brand survey data] notify failed", templateId, e instanceof Error ? e.message : e);
  }
}
