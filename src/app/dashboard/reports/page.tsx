import Link from "next/link";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, MetricTile, PageHeader } from "@/components/dashboard/ui";
import { formatDate, formatDateTime } from "@/lib/format";
import { campaignTitle } from "@/lib/campaign-requests";
import type { LiveCampaignSurvey } from "@/components/campaigns/LiveCampaignPanel";
import { reportsBySurvey, type BrandReport, type ReportSurveyLink } from "@/lib/brand-reports";
import { BrandReportList } from "@/components/surveys/BrandReportList";
import { brandDataAvailability, brandSurveyDataStatus, type BrandSurveyDataStatus } from "@/lib/brand-survey-data";

export const metadata = { title: "Reporting & analysis" };

const SURVEY_KIND: Record<string, string> = {
  pre_event: "Pre-event survey",
  post_event: "Post-event survey",
};

interface CampaignRow {
  id: string;
  reference: string;
  campaign_name: string | null;
  target_name: string | null;
  category: string | null;
  category_other: string | null;
}

interface ResultsSummary {
  counted: number;
  min_responses: number;
  last_response_at: string | null;
}

/**
 * The brand's Reporting & analysis module (13 Oct client notes: sidebar
 * modules). Every survey across the brand's campaigns in one list, with its
 * response count and a link to the results — the same totals-only view
 * brand_survey_results() (0060) gives on each campaign page, so nothing per
 * person and nothing below the anonymity floor.
 */
export default async function BrandReportsPage() {
  const { profile } = await requireRole(["brand"]);
  const supabase = await createClient();

  // The brand row and the written reports the team has published to this brand
  // (0115) don't depend on each other. Before 0115 the call errors → none.
  const [{ data: brand }, { data: reportData }, { data: linkData }] = await Promise.all([
    supabase.from("brands").select("id").eq("profile_id", profile.id).maybeSingle(),
    supabase.rpc("brand_analysis_reports", { p_campaign_id: null }),
    // Which survey each report came from (0150). Missing → listed separately.
    supabase.rpc("brand_analysis_report_surveys", { p_campaign_id: null }),
  ]);
  const reports = (reportData ?? []) as BrandReport[];
  const { data: campaignRows } = brand
    ? await supabase
        .from("campaigns")
        .select("id, reference, campaign_name, target_name, category, category_other")
        .eq("brand_id", brand.id)
        .order("created_at", { ascending: false })
    : { data: [] };
  const campaigns = (campaignRows ?? []) as CampaignRow[];

  const rows = (
    await Promise.all(
      campaigns.map(async (c) => {
        const { data } = await supabase.rpc("campaign_party_surveys", { p_campaign_id: c.id });
        const surveys = (data ?? []) as LiveCampaignSurvey[];
        return Promise.all(
          surveys.map(async (s) => {
            const [{ data: r }, access] = await Promise.all([
              supabase.rpc("brand_survey_results", { p_template_id: s.id }),
              brandSurveyDataStatus(supabase, s.id),
            ]);
            return { campaign: c, survey: s, results: (r ?? null) as ResultsSummary | null, access };
          }),
        );
      }),
    )
  ).flat();

  const totalResponses = rows.reduce((t, r) => t + (r.results?.counted ?? 0), 0);
  const open = rows.filter((r) => r.survey.status === "published").length;
  const { bySurvey, other } = reportsBySurvey(
    reports,
    (linkData ?? []) as ReportSurveyLink[],
    rows.map((r) => r.survey.id),
  );

  return (
    <div>
      <PageHeader
        title="Reporting & analysis"
        subtitle="Generated reports, survey results and anonymised survey data for your campaigns — never names or contact details."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricTile label="Surveys" value={rows.length} hint={`${open} open now`} />
        <MetricTile label="Responses" value={totalResponses} hint="Across all your campaigns" />
        <MetricTile label="Campaigns" value={campaigns.length} />
      </div>

      {/* One card per survey: its figures, downloads and written reports
          together (client, 29 Dec). */}
      <div id="written-reports" className="scroll-mt-6 space-y-4">
        {rows.length === 0 && other.length === 0 ? (
          <EmptyState
            icon="📈"
            title="No survey results yet"
            body="Once our team publishes a survey for one of your campaigns, its results appear here as responses come in."
            cta={{ href: "/dashboard/campaigns/live", label: "Go to Campaigns live" }}
          />
        ) : (
          rows.map(({ campaign, survey, results, access }) => {
            const counted = results?.counted ?? 0;
            const available = Boolean(access?.available);
            const downloads = available && access && access.passed >= access.min_responses;
            const own = bySurvey.get(survey.id) ?? [];
            return (
              <section key={survey.id} id={`survey-${survey.id}`} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-[var(--color-ink)]">{survey.title}</h2>
                    <p className="mt-0.5 text-sm text-[var(--color-ink-soft)]">
                      {SURVEY_KIND[survey.kind] ?? "Survey"} · {survey.status === "published" ? "open" : "closed"} ·{" "}
                      <Link href={`/dashboard/campaigns/live/${campaign.id}`} className="underline">
                        {campaignTitle(campaign, campaign.reference)}
                      </Link>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                      {counted} response{counted === 1 ? "" : "s"}
                      {results?.last_response_at ? ` · latest ${formatDateTime(results.last_response_at)}` : ""}
                      {access ? ` · ${brandDataAvailability(access as BrandSurveyDataStatus)}` : ""}
                    </p>
                  </div>
                  {available ? (
                    <span className="flex flex-wrap gap-2">
                      <Link href={`/dashboard/survey-results/${survey.id}`} className="btn btn-ghost text-sm">
                        Results
                      </Link>
                      {downloads && (
                        <>
                          <a href={`/dashboard/survey-results/${survey.id}/export?file=responses`} className="btn btn-ghost text-sm">
                            CSV
                          </a>
                          <a href={`/dashboard/survey-results/${survey.id}/export?file=summary`} className="btn btn-ghost text-sm">
                            Summary
                          </a>
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="chip text-xs" title="Results and downloads open when the survey closes">
                      🔒 Opens when the survey closes
                    </span>
                  )}
                </div>
                {own.length > 0 ? (
                  <div className="mt-4 border-t border-black/10 pt-4">
                    <BrandReportList reports={own} />
                  </div>
                ) : (
                  other.length === 0 && (
                    <p className="mt-4 border-t border-black/10 pt-3 text-xs text-[var(--color-ink-soft)]">
                      Your written report for this survey appears here once our team publishes it. We&apos;ll email you.
                    </p>
                  )
                )}
              </section>
            );
          })
        )}

        {other.length > 0 && (
          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-[var(--color-ink)]">Other campaign reports</h2>
            <BrandReportList
              reports={other}
              note={(r) => {
                const c = campaigns.find((x) => x.id === r.campaign_id);
                return c ? campaignTitle(c, c.reference) : undefined;
              }}
            />
          </section>
        )}
      </div>
    </div>
  );
}
