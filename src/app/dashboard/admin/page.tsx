import Link from "next/link";
import { FULFILMENT_FILTER, needsFulfilmentForm } from "@/lib/fulfilment-queue";
import { AttentionCard, AttentionLegend } from "@/components/dashboard/AttentionCard";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, MetricTile, StatusBadge } from "@/components/dashboard/ui";
import { formatDate, timeAgo, ukDayKey } from "@/lib/format";
import { formatEventDateTime } from "@/lib/event-time";
import { CampaignStageBadge } from "@/components/campaigns/CampaignStageBadge";
import { campaignStagesFor } from "@/lib/data/campaign-stages";
import { loadArtistPending } from "@/lib/data/artist-pending";
import type { CampaignStatus } from "@/lib/types";

export const metadata = { title: "Admin console" };

async function count(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: string,
) {
  const { count: c } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  return c ?? 0;
}

export default async function AdminPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const headCount = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [
    users,
    campaignRows,
    sponsoredRows,
    listingRows,
    participationRows,
    enquiryRows,
    roleCounts,
    paidInvoiceRows,
    surveyStatRows,
    surveysToReview,
    newRequests,
    codesIssued,
    surveyParticipations,
    codesRedeemed,
  ] = await Promise.all([
    count(supabase, "profiles"),
    supabase
      .from("campaigns")
      .select("id, reference, description, target_name, campaign_name, status, opens_at, matched_listing_id, created_at, brands(brand_name)")
      .order("created_at", { ascending: false }),
    supabase
      .from("sponsored_events")
      .select("id, reference, name, status, brand_agreed, artist_agreed, campaign_id, event_date, created_at, artist_profile_id")
      .order("created_at", { ascending: false }),
    supabase
      .from("event_listings")
      .select("id, status, name, reference, event_date, start_time, timezone, venue_name, city")
      .order("event_date", { ascending: true }),
    supabase.from("participations").select("id, status"),
    supabase.from("contact_messages").select("id, subject, name, handled_at, created_at"),
    Promise.all(
      (["brand", "artist", "event", "audience"] as const).map((role) =>
        headCount(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", role)),
      ),
    ),
    supabase.from("invoices").select("amount_gbp, refunded_gbp, paid_at").eq("status", "paid"),
    // Running survey counters (0059) — a row per survey, not per response.
    supabase.from("survey_template_stats").select("pending_count, pass_count, review_count, reject_count"),
    headCount(supabase.from("survey_responses").select("id", { count: "exact", head: true }).eq("quality_status", "review")),
    headCount(supabase.from("campaign_intake_requests").select("id", { count: "exact", head: true }).eq("status", "submitted")),
    headCount(supabase.from("reward_codes").select("id", { count: "exact", head: true }).neq("status", "void")),
    headCount(
      supabase
        .from("survey_responses")
        .select("id", { count: "exact", head: true })
        .not("participation_id", "is", null)
        .neq("quality_status", "reject"),
    ),
    headCount(supabase.from("reward_codes").select("id", { count: "exact", head: true }).eq("status", "redeemed")),
  ]);
  const [brandCount, artistCount, organiserCount, audienceCount] = roleCounts;

  const campaigns = campaignRows.data ?? [];
  // One stage definition for the whole portal (campaign-stage.ts): the
  // "Campaigns to match" count below and the Campaigns tab's "Needs matching"
  // chip both read it, so they can't disagree (QA 31 Oct M-03).
  //
  // The stages, the ready fulfilment forms and the artist-pending list don't
  // depend on each other, so they load together — one wait instead of three
  // (QA 8 Nov: admin sign-in ~10s).
  const [allStages, { data: readyForms }, artistPending] = await Promise.all([
    campaignStagesFor(
      supabase,
      campaigns as { id: string; status: CampaignStatus; opens_at: string | null }[],
      "admin",
    ),
    // Fulfilment forms the team still has to fill in and send (0104): open
    // proposals with an artist and no form marked ready. Missing table → none.
    supabase.from("sponsored_event_fulfilment").select("sponsored_event_id").not("ready_at", "is", null),
    loadArtistPending(supabase),
  ]);
  const recentStages = new Map(
    (campaigns as { id: string }[]).slice(0, 5).flatMap((c) => {
      const st = allStages.get(c.id);
      return st ? [[c.id, st] as const] : [];
    }),
  );
  const sponsored = sponsoredRows.data ?? [];
  const listings = listingRows.data ?? [];
  // Every listed event from today on, soonest first (General Notes, 13 Oct:
  // the overview only showed a count).
  const todayKey = ukDayKey(new Date());
  const upcomingListings = listings.filter(
    (l) => l.event_date && l.event_date >= todayKey && l.status !== "closed" && l.status !== "draft",
  );
  const participations = participationRows.data ?? [];
  const enquiries = enquiryRows.data ?? [];

  // --- the queue that actually needs a human ---
  const needsMatching = campaigns.filter((c) => allStages.get(c.id)?.key === "needs_matching");
  // Only proposals still being agreed — withdrawn siblings and settled deals
  // aren't waiting on anyone.
  const awaitingAgreement = sponsored.filter(
    (e) => e.status === "in_progress" && (!e.brand_agreed || !e.artist_agreed),
  );
  const openEnquiries = enquiries.filter((e) => !e.handled_at);

  const readyIds = new Set(((readyForms ?? []) as { sponsored_event_id: string }[]).map((r) => r.sponsored_event_id));
  const formsToSetUp = sponsored.filter((e) => needsFulfilmentForm(e, readyIds));
  const verifiedUnrewarded = participations.filter(
    (p) => p.status === "attendance_verified",
  );


  // Unpaid campaigns, split by whether the order form is approved yet — the
  // invoice only exists after that (client, 8 Dec).
  const awaitingOrderForm = campaigns.filter((c) => allStages.get(c.id)?.key === "awaiting_order_form");
  const awaitingPayment = campaigns.filter(
    (c) => c.status === "awaiting_payment" && allStages.get(c.id)?.key !== "awaiting_order_form",
  );
  const liveDeals = sponsored.filter((e) => e.status === "confirmed");
  const liveCampaignIds = new Set(liveDeals.map((e) => e.campaign_id).filter(Boolean));
  const surveyTotals = ((surveyStatRows.data ?? []) as {
    pending_count: number; pass_count: number; review_count: number; reject_count: number;
  }[]).reduce(
    (t, r) => ({ counted: t.counted + r.pending_count + r.pass_count + r.review_count, rejected: t.rejected + r.reject_count }),
    { counted: 0, rejected: 0 },
  );
  // Revenue = paid invoices less refunds, inc. VAT. "This month" by London date.
  const monthPrefix = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date()).slice(0, 7);
  const paidInvoices = (paidInvoiceRows.data ?? []) as { amount_gbp: number; refunded_gbp: number; paid_at: string | null }[];
  const net = (i: { amount_gbp: number; refunded_gbp: number }) => Number(i.amount_gbp) - Number(i.refunded_gbp ?? 0);
  const revenueToDate = paidInvoices.reduce((t, i) => t + net(i), 0);
  const revenueThisMonth = paidInvoices
    .filter((i) => i.paid_at && new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(i.paid_at)).startsWith(monthPrefix))
    .reduce((t, i) => t + net(i), 0);
  const gbp = (n: number) => `£${n.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;


  // Order from the Admin Portal brief (9 Oct).
  const attention = [
    {
      label: "Campaigns to match",
      count: needsMatching.length,
      href: "/dashboard/admin/campaigns?stage=needs_matching",
      status: "needs_us" as const,
    },
    {
      label: "Fulfilment forms to set up",
      count: formsToSetUp.length,
      // The whole list, not the first one (client, 8 Dec: the tile opened one
      // campaign's form with no way to reach the other events' forms).
      href: `/dashboard/admin/events?tab=sponsored&status=${FULFILMENT_FILTER}`,
      status: "needs_us" as const,
    },
    {
      label: "Codes & artist steps",
      count: artistPending.artistEvents + artistPending.teamOnlyEvents,
      href: "/dashboard/admin/artist-pending",
      status: (artistPending.overdueEvents ? "overdue" : "needs_us") as "overdue" | "needs_us",
      hint: artistPending.overdueEvents
        ? `${artistPending.overdueEvents} past the codes deadline`
        : artistPending.peopleWaiting
          ? `${artistPending.peopleWaiting} waiting for a code`
          : artistPending.responsesToReview
            ? `${artistPending.responsesToReview} responses to review`
            : artistPending.readyToOpen
              ? `${artistPending.readyToOpen} ready to open`
              : undefined,
    },
    {
      label: "Awaiting agreement",
      count: awaitingAgreement.length,
      href: "/dashboard/admin/events?tab=sponsored",
      status: "waiting" as const,
    },
    {
      label: "Awaiting order form",
      count: awaitingOrderForm.length,
      href: "/dashboard/admin/campaigns?stage=awaiting_order_form",
      status: "needs_us" as const,
    },
    {
      label: "Awaiting payment",
      count: awaitingPayment.length,
      href: "/dashboard/admin/campaigns?stage=awaiting_payment",
      status: "waiting" as const,
    },
    {
      label: "Surveys awaiting review",
      count: surveysToReview,
      href: "/dashboard/admin/surveys/responses?status=review",
      status: "needs_us" as const,
    },
    {
      label: "Open enquiries",
      count: openEnquiries.length,
      href: "/dashboard/admin/enquiries?filter=open",
      status: "needs_us" as const,
    },
    {
      label: "New campaign requests",
      count: newRequests,
      href: "/dashboard/admin/campaigns/intake",
      status: "needs_us" as const,
    },
    {
      label: "Checked in, no code yet",
      count: verifiedUnrewarded.length,
      href: "/dashboard/admin/participants?status=attendance_verified",
      status: "needs_us" as const,
    },
  ];

  const funnel = [
    { label: "Registered", n: participations.length },
    { label: "Took a survey", n: surveyParticipations },
    {
      label: "Checked in",
      n: participations.filter((p) =>
        ["attendance_verified", "reward_released"].includes(p.status),
      ).length,
    },
    {
      label: "Code issued",
      n: participations.filter((p) => p.status === "reward_released").length,
    },
  ];
  const pct = (n: number) =>
    participations.length ? Math.round((n / participations.length) * 100) : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin console"
        subtitle="What needs attention, and how the platform is performing."
      />

      {/* Needs attention */}
      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Needs attention</h2>
          <AttentionLegend />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {attention.map((a) => (
            <AttentionCard
              key={a.label}
              label={a.label}
              count={a.count}
              href={a.href}
              status={a.status}
              hint={"hint" in a ? a.hint : undefined}
            />
          ))}
        </div>
      </section>

      {/* Scale */}
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold text-[var(--color-ink)]">
          Platform
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <MetricTile label="Users" value={users} />
          <MetricTile label="Brands" value={brandCount} />
          <MetricTile label="Artists" value={artistCount + organiserCount} hint={organiserCount ? `incl. ${organiserCount} pre-merge organisers` : undefined} />
          <MetricTile label="Audience" value={audienceCount} />
          <MetricTile label="Revenue this month" value={gbp(revenueThisMonth)} hint="paid invoices, inc. VAT, less refunds" />
          <MetricTile label="Revenue to date" value={gbp(revenueToDate)} hint="paid invoices, inc. VAT, less refunds" />
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-semibold text-[var(--color-ink)]">
          Campaigns
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <MetricTile label="Campaigns launched" value={campaigns.length} />
          <MetricTile label="Campaigns live" value={liveCampaignIds.size} hint="event confirmed" />
          <MetricTile label="Surveys completed" value={surveyTotals.counted} hint="not rejected" />
          <MetricTile label="Surveys rejected" value={surveyTotals.rejected} />
          <MetricTile label="Codes issued" value={codesIssued} />
          <MetricTile
            label="Codes redeemed"
            value={codesRedeemed}
            hint={`${listings.filter((l) => l.status === "available").length} listings open`}
          />
        </div>
      </section>

      <section className="card min-w-0 p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Active campaigns</h2>
          <Link href="/dashboard/admin/campaigns?live=yes" className="text-sm font-semibold text-[var(--color-brand-dark)]">
            See all →
          </Link>
        </div>
        {liveDeals.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-soft)]">No campaign is live right now.</p>
        ) : (
          <div className="space-y-2">
            {liveDeals.slice(0, 8).map((e) => {
              const c = campaigns.find((x) => x.id === e.campaign_id);
              return (
                <Link
                  key={e.id}
                  href={c ? `/dashboard/admin/campaigns/${c.id}` : `/dashboard/admin/events/sponsored/${e.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-mist)] px-4 py-2.5 text-sm transition hover:bg-white"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {c ? `${c.reference} · ${(c.brands as unknown as { brand_name: string } | null)?.brand_name ?? ""} — ` : ""}
                    {e.name}
                  </span>
                  <span className="text-xs text-[var(--color-ink-soft)]">{e.event_date ? formatDate(e.event_date) : ""}</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="card min-w-0 p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Upcoming events</h2>
          <Link href="/dashboard/admin/events" className="text-sm font-semibold text-[var(--color-brand-dark)]">
            See all →
          </Link>
        </div>
        {upcomingListings.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-soft)]">No published events from today on.</p>
        ) : (
          <div className="space-y-2">
            {upcomingListings.slice(0, 8).map((l) => (
              <Link
                key={l.id}
                href={`/dashboard/events/${l.id}/view`}
                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-mist)] px-4 py-2.5 text-sm transition hover:bg-white"
              >
                <span className="min-w-0 flex-1 truncate">
                  {l.name}
                  {l.venue_name || l.city ? (
                    <span className="text-[var(--color-ink-soft)]"> · {[l.venue_name, l.city].filter(Boolean).join(", ")}</span>
                  ) : null}
                </span>
                <StatusBadge status={l.status} />
                <span className="shrink-0 text-xs text-[var(--color-ink-soft)]">
                  {formatEventDateTime({ date: l.event_date, time: l.start_time, timeZone: l.timezone })}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Funnel */}
      <section className="card p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
          Audience funnel
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {funnel.map((s) => (
            <div key={s.label}>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[var(--color-ink-soft)]">
                  {s.label}
                </span>
                <span className="font-display text-lg font-semibold text-[var(--color-ink)]">
                  {s.n}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full rounded-full bg-[var(--color-brand)]"
                  style={{ width: `${pct(s.n)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                {pct(s.n)}%
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* min-w-0: grid items default to min-width:auto and would otherwise
            size to the widest row's content, pushing the page sideways. */}
        <section className="card min-w-0 p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
              Recent campaigns
            </h2>
            <Link
              href="/dashboard/admin/campaigns"
              className="text-sm font-semibold text-[var(--color-brand-dark)]"
            >
              See all →
            </Link>
          </div>
          {campaigns.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-soft)]">No campaigns yet.</p>
          ) : (
            <div className="space-y-2">
              {campaigns.slice(0, 5).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-mist)] px-4 py-2.5 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {c.reference} — {c.campaign_name || c.description}
                  </span>
                  {recentStages.get(c.id) && <CampaignStageBadge stage={recentStages.get(c.id)!} />}
                  <span className="text-xs text-[var(--color-ink-soft)]">
                    {timeAgo(c.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* min-w-0: grid items default to min-width:auto and would otherwise
            size to the widest row's content, pushing the page sideways. */}
        <section className="card min-w-0 p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
              Recent partnerships
            </h2>
            <Link
              href="/dashboard/admin/events"
              className="text-sm font-semibold text-[var(--color-brand-dark)]"
            >
              See all →
            </Link>
          </div>
          {sponsored.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-soft)]">
              No partnered events yet.
            </p>
          ) : (
            <div className="space-y-2">
              {sponsored.slice(0, 5).map((e) => (
                <Link
                  key={e.id}
                  href={`/dashboard/admin/events/sponsored/${e.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-mist)] px-4 py-2.5 text-sm transition hover:bg-white"
                >
                  <span className="min-w-0 flex-1 truncate">{e.name}</span>
                  <StatusBadge status={e.status} />
                  <span className="text-xs text-[var(--color-ink-soft)]">
                    {timeAgo(e.created_at)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
