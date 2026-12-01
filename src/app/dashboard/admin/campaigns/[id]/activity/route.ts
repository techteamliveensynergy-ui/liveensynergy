import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { campaignActivityCsv, loadCampaignActivity } from "@/lib/campaign-activity";

/**
 * CSV download of one campaign's activity log (0134) — for audits. Admin only
 * (requireRole + RLS on campaign_activity); every download is itself recorded
 * in admin_audit_log.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const supabase = await createClient();

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("id, reference")
    .eq("id", id)
    .maybeSingle<{ id: string; reference: string | null }>();
  if (!campaign) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });

  const { rows, error } = await loadCampaignActivity(supabase, id);
  if (error) return NextResponse.json({ error: "Couldn't read the activity log." }, { status: 500 });

  const { error: auditError } = await supabase.rpc("log_admin_action", {
    p_action: "campaign.activity_export",
    p_target_type: "campaign",
    p_target_id: id,
    p_detail: { reference: campaign.reference, rows: rows.length },
  });
  if (auditError) console.error("[campaign activity export] audit log failed", auditError.message);

  const stamp = new Date().toISOString().slice(0, 10);
  const name = `${campaign.reference ?? "campaign"}-activity-log-${stamp}.csv`;
  return new NextResponse(campaignActivityCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
