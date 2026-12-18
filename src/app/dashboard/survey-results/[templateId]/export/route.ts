import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { brandResponsesCsv, brandSummaryCsv, brandSurveyDataStatus } from "@/lib/brand-survey-data";

export const dynamic = "force-dynamic";

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "survey";

/**
 * The brand's anonymised survey downloads (0138):
 *   ?file=responses  one row per passed response — no names, emails, phones,
 *                    dates of birth or Person ID; open text masked
 *   ?file=summary    counts and percentages per question
 * Only once the survey has closed or an admin shared it, and from 5 passed
 * responses up — the database refuses otherwise. Every download is audited.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ templateId: string }> }) {
  await requireRole(["brand", "admin"]);
  const { templateId } = await params;
  const file = req.nextUrl.searchParams.get("file") === "summary" ? "summary" : "responses";
  const supabase = await createClient();

  const status = await brandSurveyDataStatus(supabase, templateId);
  if (!status) return new Response("Not found", { status: 404 });
  if (!status.available) return new Response("This survey's data isn't available yet — it opens when the survey closes.", { status: 403 });
  if (status.passed < status.min_responses) {
    return new Response(`The data opens from ${status.min_responses} responses, so nobody can be singled out.`, { status: 403 });
  }

  const csv = file === "summary" ? await brandSummaryCsv(supabase, templateId) : await brandResponsesCsv(supabase, templateId);
  if (csv == null) return new Response("The download couldn't be prepared — please try again.", { status: 500 });

  const { error: logError } = await supabase.rpc("log_brand_survey_download", { p_template_id: templateId, p_file: file });
  if (logError) console.error("[brand survey download] audit log failed", templateId, logError.message);

  const { data: r } = await supabase.rpc("brand_survey_results", { p_template_id: templateId });
  const title = (r as { title?: string } | null)?.title ?? "survey";
  const filename = `${slug(title)}-${file}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
