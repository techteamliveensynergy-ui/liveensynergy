import { PageHint } from "@/components/guide/PageHint";
import { guideState } from "@/lib/brand-guide";
import Link from "next/link";
import { orderFormFacts } from "@/lib/campaign-progress";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/dashboard/ui";
import { formatDate } from "@/lib/format";
import { formatGbp, invoiceDisplayStatus } from "@/lib/billing";
import { campaignTitle, requestCategoryLabel } from "@/lib/campaign-requests";
import { ORDER_FORM_STATUS_LABELS, type OrderFormStatus } from "@/lib/order-forms";
import { CampaignProgress, type CampaignEventRow } from "@/components/campaigns/CampaignProgress";
import { CampaignStageBadge } from "@/components/campaigns/CampaignStageBadge";
import { campaignStage } from "@/lib/campaign-stage";
import { DetailFact as Fact } from "@/components/campaigns/DetailFact";
import type { LiveCampaignSurvey } from "@/components/campaigns/LiveCampaignPanel";
import { reportsBySurvey, type BrandReport, type ReportSurveyLink } from "@/lib/brand-reports";
import { BrandReportList } from "@/components/surveys/BrandReportList";
import type { Campaign, Invoice } from "@/lib/types";
import { CAMPAIGN_COLUMNS } from "@/lib/campaign-columns";

export const metadata = { title: "Campaign" };

type EventRow = CampaignEventRow & { reference: string; event_date: string | null; artist_display_name?: string | null; artist_profile_id?: string | null };

interface OrderFormRow {
  id: string;
  reference: string;
  status: OrderFormStatus;
  total_gbp: number | null;
}

const SURVEY_KIND: Record<string, string> = {
  pre_event: "Pre-event survey",
  post_event: "Post-event survey",
};

/**
 * One of a brand's live campaigns (client feedback, 13 Oct: "should be able
 * to click into the campaigns to view them"). Gathers everything the brand
 * may see about it in one place: the next-step checklist, its order form and
 * invoices, the sponsored events it produced, its surveys (results are the
 * brand's aggregated view — brand_survey_results(), 0060) and the details it
 * was set up with. Read-only: campaigns are admin-update-only under RLS, so
 * changes go through the team.
 */
export default async function BrandCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile, user } = await requireRole(["brand"]);
  const supabase = await createClient();

  const { data: brand } = await supabase.from("brands").select("id").eq("profile_id", profile.id).maybeSingle();
  // Scoped by brand as well as by RLS, so another brand's id is a plain 404.
  const { data } = brand
    ? await supabase.from("campaigns").select(CAMPAIGN_COLUMNS).eq("id", id).eq("brand_id", brand.id).maybeSingle<Campaign>()
    : { data: null };
  if (!data) notFound();
  const c = data as Campaign;

  const [
    { data: eventData },
    { data: invoiceData },
    { data: orderFormData },
    { data: requestData },
    { data: surveyData },
    { data: reportData },
    { data: linkData },
  ] =
    await Promise.all([
      supabase
        .from("sponsored_events")
        .select("id, name, reference, campaign_id, status, event_date, reward_codes_confirmed_at, artist_display_name, artist_profile_id")
        .eq("campaign_id", c.id)
        .order("created_at", { ascending: true }),
      // A brand never sees a draft invoice (RLS since 0047; filtered here too).
      supabase
        .from("invoices")
        .select("*")
        .eq("campaign_id", c.id)
        .neq("status", "draft")
        .order("created_at", { ascending: false }),
      supabase
        .from("campaign_order_forms")
        .select("id, reference, status, total_gbp")
        .eq("campaign_id", c.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("campaign_intake_requests")
        .select("id, reference")
        .eq("converted_campaign_id", c.id)
        .limit(1)
        .maybeSingle<{ id: string; reference: string }>(),
      // No survey can be live before payment opens the campaign.
      c.status === "awaiting_payment"
        ? Promise.resolve({ data: [] })
        : supabase.rpc("campaign_party_surveys", { p_campaign_id: c.id }),
      // Survey reports the team published to this brand (0115). Missing → none.
      supabase.rpc("brand_analysis_reports", { p_campaign_id: c.id }),
      // Which survey each came from (0150). Missing → listed below the surveys.
      supabase.rpc("brand_analysis_report_surveys", { p_campaign_id: c.id }),
    ]);

  const events = (eventData ?? []) as EventRow[];
  const invoices = (invoiceData ?? []) as Invoice[];
  const orderForms = (orderFormData ?? []) as OrderFormRow[];
  const surveys = (surveyData ?? []) as LiveCampaignSurvey[];
  const { bySurvey, other: otherReports } = reportsBySurvey(
    (reportData ?? []) as BrandReport[],
    (linkData ?? []) as ReportSurveyLink[],
    surveys.map((s) => s.id),
  );
  const request = requestData;
  const openInvoice = invoices.find((i) => i.status === "sent" || i.status === "overdue");
  const formFacts = orderFormFacts(orderForms, invoices);
  const currentForm = orderForms.find((f) => f.status === "approved") ?? orderForms[0] ?? null;
  // Withdrawn proposals are history, not something the brand needs to act on.
  const visibleEvents = events.filter((e) => e.status !== "withdrawn");

  const title = campaignTitle(c, `Campaign ${c.reference}`);

  return (
    <div className="space-y-6">
      <Link href="/dashboard/campaigns/live" className="btn btn-ghost text-sm">
        ← Back to Campaigns live
      </Link>

      <PageHint hint="campaign" seen={guideState(user).hints ?? []} />

      <section className="card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">{title}</h1>
          <CampaignStageBadge
            stage={campaignStage({
              status: c.status,
              settled: events.find((e) => e.status === "confirmed" || e.status === "completed") ?? null,
              openProposals: events.filter((e) => e.status === "in_progress").length,
              surveyPublished: surveys.some((s) => s.status === "published"),
              opensAt: c.opens_at,
              paymentWaived: !!c.payment_waived_at,
              ...formFacts,
            })}
          />
        </div>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          Ref {c.reference} · Set up {formatDate(c.created_at)}
          {request && (
            <>
              {" · From request "}
              <Link
                href={`/dashboard/campaigns/requests/${request.id}`}
                className="font-semibold text-[var(--color-brand-dark)] underline"
              >
                {request.reference}
              </Link>
            </>
          )}
        </p>

        <div className="mt-4">
          <CampaignProgress
            campaign={c}
            events={events}
            surveyPublished={surveys.some((s) => s.status === "published")}
            invoice={openInvoice}
            orderForm={currentForm ? { id: currentForm.id, status: currentForm.status } : null}
            invoiceIssued={formFacts.invoiceIssued}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Order form &amp; invoices</h2>
          {orderForms.length === 0 && invoices.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
              Our team will send your order form here to approve; the invoice follows once it&apos;s approved.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {orderForms.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/order-forms/${f.id}`}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm transition ${
                      f.status === "sent"
                        ? "bg-[var(--color-brand)] text-white"
                        : "bg-[var(--color-mist)] hover:bg-[var(--color-mist)]/70"
                    }`}
                  >
                    <span>
                      <span className="font-semibold">Order form {f.reference}</span>
                      {f.total_gbp != null ? ` · ${formatGbp(f.total_gbp)} incl. VAT` : ""}
                    </span>
                    <span className={f.status === "sent" ? "font-semibold" : "chip"}>
                      {f.status === "sent" ? "Review & approve →" : ORDER_FORM_STATUS_LABELS[f.status]}
                    </span>
                  </Link>
                </li>
              ))}
              {invoices.map((inv) => (
                <li key={inv.id}>
                  <Link
                    href={`/dashboard/campaigns/invoices/${inv.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm transition hover:bg-[var(--color-mist)]/70"
                  >
                    <span>
                      <span className="font-semibold">Invoice {inv.reference}</span> · {formatGbp(inv.amount_gbp)}
                      {inv.vat_gbp != null ? " inc. VAT" : ""}
                      {inv.due_date ? ` · due ${formatDate(inv.due_date)}` : ""}
                    </span>
                    <StatusBadge status={invoiceDisplayStatus(inv)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {c.payment_waived_at && (
            <p className="mt-3 text-xs text-[var(--color-ink-soft)]">
              Payment for this campaign was arranged with our team on {formatDate(c.payment_waived_at)}.
            </p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="font-display text-lg font-semibold">Events</h2>
          {visibleEvents.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
              Our team is lining up fitting events for this campaign — suggestions appear here for you to look at
              {c.status === "awaiting_payment" ? ", even before the invoice is paid" : ""}.
            </p>
          ) : (
            <>
            {c.status === "awaiting_payment" && (
              // Suggesting before payment (client, 11 Nov).
              <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
                Have a look at the suggested events and agree to the one you&apos;d like. The artist is asked to confirm
                once the invoice is paid, and registration opens after that.
              </p>
            )}
            <ul className="mt-3 space-y-2">
              {visibleEvents.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/dashboard/sponsored/${e.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm transition hover:bg-[var(--color-mist)]/70"
                  >
                    <span>
                      <span className="font-semibold">{e.name}</span>
                      {/* Who the artist is, to compare suggestions (client, 11 Nov). */}
                      {e.artist_display_name && (
                        <span className="text-[var(--color-ink)]"> · with {e.artist_display_name}</span>
                      )}
                      <span className="text-[var(--color-ink-soft)]">
                        {" "}
                        · {e.reference}
                        {e.event_date ? ` · ${formatDate(e.event_date)}` : ""}
                      </span>
                    </span>
                    <StatusBadge status={e.status} />
                  </Link>
                </li>
              ))}
            </ul>
            </>
          )}
        </section>

        {/* Each survey's card holds its links, results and reports (client, 29 Dec). */}
        <section id="reports" className="card scroll-mt-6 p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Surveys &amp; reports</h2>
          {surveys.length === 0 && otherReports.length === 0 && (
            <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
              The campaign survey appears here once our team publishes it, with its results and report.
            </p>
          )}
          {surveys.length > 0 && (
            <ul className="mt-3 space-y-3">
              {surveys.map((s) => {
                const own = bySurvey.get(s.id) ?? [];
                return (
                  <li key={s.id} className="rounded-xl bg-[var(--color-mist)] p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span>
                        <span className="font-semibold">{s.title}</span>
                        <span className="text-[var(--color-ink-soft)]">
                          {" "}
                          · {SURVEY_KIND[s.kind] ?? "Survey"} · {s.status === "published" ? "open" : "closed"}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        {s.status === "published" && s.is_public && (
                          <Link href={`/survey/${s.id}`} target="_blank" className="btn btn-ghost text-xs">
                            Open survey ↗
                          </Link>
                        )}
                        <Link href={`/dashboard/survey-results/${s.id}`} className="btn btn-ghost text-xs">
                          View results
                        </Link>
                      </span>
                    </div>
                    {own.length > 0 ? (
                      <div className="mt-3">
                        <BrandReportList reports={own} />
                      </div>
                    ) : (
                      otherReports.length === 0 && (
                        <p className="mt-2 text-xs text-[var(--color-ink-soft)]">
                          The report for this survey appears here once it&apos;s published. We&apos;ll email you.
                        </p>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {otherReports.length > 0 && (
            <div className="mt-4">
              {surveys.length > 0 && <h3 className="mb-2 text-sm font-semibold">Other campaign reports</h3>}
              <BrandReportList reports={otherReports} />
            </div>
          )}
        </section>
      </div>

      <section className="card p-6">
        <h2 className="font-display text-lg font-semibold">Campaign details</h2>
        {c.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.image_url} alt="" className="mt-4 max-h-64 w-full rounded-xl object-cover" />
        )}
        <dl className="mt-4 grid gap-5 text-sm sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Fact label="Campaign description" value={c.description} />
          </div>
          <Fact label="Budget" value={`£${Number(c.budget_gbp).toLocaleString("en-GB")}`} />
          <Fact
            label="Participants in your package"
            value={c.package_participant_count ? c.package_participant_count.toLocaleString("en-GB") : null}
          />
          <Fact label="Category" value={requestCategoryLabel(c)} />
          <Fact label="Location" value={c.preferred_location} />
          <Fact label="Timeline" value={c.preferred_timeline} />
          <Fact label="Artist / event in mind" value={c.target_name} />
          <Fact label="What participants receive" value={c.reward_rules} />
          <Fact label="Potential campaign questions" value={c.expected_outcomes} />
          <Fact label="Anything else" value={c.additional_info} />
          <Fact
            label="Event you suggested"
            value={
              c.suggested_event_note || c.suggested_event_url ? (
                <>
                  {c.suggested_event_note}
                  {c.suggested_event_url && (
                    <>
                      {c.suggested_event_note ? " " : ""}
                      <a href={c.suggested_event_url} target="_blank" rel="noopener noreferrer" className="underline">
                        {c.suggested_event_url}
                      </a>
                    </>
                  )}
                </>
              ) : null
            }
          />
          <Fact
            label="Campaign manager"
            value={[c.manager_name, c.manager_email, c.manager_phone].filter(Boolean).join(" · ") || null}
          />
        </dl>
        <p className="mt-5 text-xs text-[var(--color-ink-soft)]">
          Need to change something?{" "}
          <Link href="/dashboard/messages?tab=support" className="underline">
            Message the Live En Synergy team
          </Link>
        </p>
      </section>
    </div>
  );
}
