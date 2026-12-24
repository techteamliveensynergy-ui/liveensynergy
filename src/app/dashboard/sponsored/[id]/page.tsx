import { EventBanner } from "@/components/EventBanner";
import { DeclineProposal } from "./DeclineProposal";
import { campaignTitle } from "@/lib/campaign-requests";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatusBadge } from "@/components/dashboard/ui";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import type {
  EventListing,
  Participation,
  SponsoredEvent,
  SponsoredEventAsset,
  SponsoredEventChangeRequest,
  SponsoredEventCancellationRequest,
  SponsoredEventProof,
  SponsoredEventRewardTier,
  RewardCode,
  RewardCodePoolEntry,
  SponsoredEventSurveyCompletion,
  TicketSalesReport,
} from "@/lib/types";
import { eventStartInstant, formatEventDateTime } from "@/lib/event-time";
import { attendUrl } from "@/lib/attendance";
import { qrCodeDataUrl } from "@/lib/qr";
import { LiveCampaignPanel, type LiveCampaignSurvey } from "@/components/campaigns/LiveCampaignPanel";
import { ORDER_FORM_STATUS_LABELS, type OrderFormStatus } from "@/lib/order-forms";
import {
  toggleAgreement,
  markCompleted,
  contactSupport,
  updateParticipation,
} from "../actions";
import { ProofUploadSection } from "./ProofUploadSection";
import { RewardEngineDisplay } from "./RewardEngineDisplay";
import { ArtistDetailsCard, type ArtistDetails } from "./ArtistDetailsCard";
import { BrandPromoCard, FulfilmentCards, FulfilmentConsent, type BrandPromoCommitments } from "./FulfilmentSection";
import { signedUrlFor } from "@/lib/storage";
import { ArtistInvoiceCard, type InvoiceFile } from "./ArtistInvoiceCard";
import type { FulfilmentForm } from "@/lib/fulfilment";
import { ARTIST_TYPES } from "@/lib/constants";
import { ChangeRequestSection } from "./ChangeRequestSection";
import { CancellationRequestSection } from "./CancellationRequestSection";
import { isCancelledEvent } from "@/lib/event-safety";
import { UK_TIME_ZONE, formatDateTime } from "@/lib/format";

export const metadata = { title: "Partnered event" };

type ParticipantRow = Participation & {
  profiles: { full_name: string | null } | null;
};

function money(value: number | null | undefined) {
  if (value == null) return "—";
  return `£${Number(value).toLocaleString("en-GB", {
    maximumFractionDigits: 2,
  })}`;
}

export default async function SponsoredEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; reason?: string }>;
}) {
  const { id } = await params;
  const { notice, reason } = await searchParams;
  const { profile } = await requireRole(["brand", "artist", "event"]);
  const supabase = await createClient();

  const { data: ev } = await supabase
    .from("sponsored_events")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!ev) notFound();
  const event = ev as SponsoredEvent;

  const [
    { data: brand },
    { data: listingRow },
    { data: assetRows },
    { data: parts },
    { data: campaignRow },
    { data: proofRows },
    { data: tierRows },
    { data: changeRows },
    { data: reportRows },
    { data: cancelRows },
  ] =
    await Promise.all([
      supabase.from("brands").select("id").eq("profile_id", profile.id).maybeSingle(),
      event.listing_id
        ? supabase
            .from("event_listings")
            .select("*")
            .eq("id", event.listing_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("sponsored_event_assets")
        .select("*")
        .eq("sponsored_event_id", id)
        .order("created_at", { ascending: true }),
      // Names come through the "profiles: read my event participants" policy
      // added in 0021 — before it, this list could only show an id fragment.
      // Names are the artist's to see (who they verify at the door). A brand
      // gets aggregates only (QA 31 Oct M-01): the render below never shows a
      // name to a brand, and 0100 stops the profiles policy returning one.
      supabase
        .from("participations")
        .select("*, profiles(full_name)")
        .eq("sponsored_event_id", id)
        .order("created_at", { ascending: true }),
      // Only readable by the brand (campaigns RLS is brand-owner-or-admin) —
      // an artist viewer gets null here and the places count below is left off.
      event.campaign_id
        ? supabase
            .from("campaigns")
            .select("package_participant_count, status, reference, campaign_name, target_name, category, category_other")
            .eq("id", event.campaign_id)
            .maybeSingle<{
              package_participant_count: number | null;
              status: string;
              reference: string;
              campaign_name: string | null;
              target_name: string | null;
              category: string | null;
              category_other: string | null;
            }>()
        : Promise.resolve({ data: null }),
      supabase
        .from("sponsored_event_proofs")
        .select("*")
        .eq("sponsored_event_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("sponsored_event_reward_tiers")
        .select("*")
        .eq("sponsored_event_id", id)
        .order("rank"),
      supabase
        .from("sponsored_event_change_requests")
        .select("*")
        .eq("sponsored_event_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("ticket_sales_reports")
        .select("*")
        .eq("sponsored_event_id", id)
        .order("created_at", { ascending: false }),
      // Cancellation requests (0114). Missing table → none.
      supabase
        .from("sponsored_event_cancellation_requests")
        .select("*")
        .eq("sponsored_event_id", id)
        .order("created_at", { ascending: false }),
    ]);

  // Discount codes (0045) — both parties read the pool, and issued codes
  // through sponsored_event_party_codes (0060), which has no participant or
  // redeemer column: which person got which code is admin-only.
  const [{ data: poolRows }, { data: rewardCodeRows }] = await Promise.all([
    supabase
      .from("reward_code_pool")
      .select("*")
      .eq("sponsored_event_id", id)
      .order("created_at", { ascending: true }),
    supabase.from("sponsored_event_party_codes").select("*").eq("sponsored_event_id", id),
  ]);
  const rewardPool = (poolRows ?? []) as RewardCodePoolEntry[];
  const rewardCodes = ((rewardCodeRows ?? []) as Omit<RewardCode, "participation_id" | "issued_by" | "redeemed_by">[]).map(
    (c): RewardCode => ({ ...c, participation_id: null, issued_by: null, redeemed_by: null }),
  );

  const { data: completionRows } = await supabase
    .from("sponsored_event_survey_completions")
    .select("sponsored_event_id, participation_id, kind, submitted_at")
    .eq("sponsored_event_id", id);
  const completions = (completionRows ?? []) as SponsoredEventSurveyCompletion[];
  const completedParticipations = new Set(completions.map((c) => c.participation_id));

  // Live campaign block (Admin Portal brief, 9 Oct): survey links come through
  // campaign_party_surveys() (0060) — neither party has a read policy on
  // survey_templates; the brand's order form through its own read policy.
  const [{ data: partySurveyRows }, { data: brandOrderForm }] = await Promise.all([
    event.campaign_id
      ? supabase.rpc("campaign_party_surveys", { p_campaign_id: event.campaign_id })
      : Promise.resolve({ data: [] }),
    event.campaign_id && brand && brand.id === event.brand_id
      ? supabase
          .from("campaign_order_forms")
          .select("id, status")
          .eq("campaign_id", event.campaign_id)
          .maybeSingle<{ id: string; status: string }>()
      : Promise.resolve({ data: null }),
  ]);
  const partySurveys = (partySurveyRows ?? []) as LiveCampaignSurvey[];

  // Category / capacity / ticket price (QA 31 Oct L-04): the brand can't read
  // the source listing once it's committed, so the parties get these event
  // facts through sponsored_event_listing_facts() (0100). Falls back to the
  // listing read when the function isn't applied yet.
  const { data: factRows } = event.listing_id
    ? await supabase.rpc("sponsored_event_listing_facts", { p_sponsored_event_id: id })
    : { data: null };
  const listingFacts = ((factRows ?? []) as {
    category: string | null;
    capacity: number | null;
    ticket_price_gbp: number | null;
    venue_name: string | null;
    city: string | null;
    country: string | null;
  }[])[0] ?? null;
  const listing = (listingRow
    ? { ...(listingRow as EventListing), ...(listingFacts ?? {}) }
    : listingFacts) as EventListing | null;
  const assets = (assetRows ?? []) as SponsoredEventAsset[];
  const participations = (parts ?? []) as ParticipantRow[];
  const proofs = (proofRows ?? []) as SponsoredEventProof[];
  const rewardTiers = (tierRows ?? []) as SponsoredEventRewardTier[];
  const changeRequests = (changeRows ?? []) as SponsoredEventChangeRequest[];
  const cancellationRequests = (cancelRows ?? []) as SponsoredEventCancellationRequest[];
  const cancelled = isCancelledEvent(event);
  const salesReports = (reportRows ?? []) as TicketSalesReport[];

  const isBrand = !!brand && brand.id === event.brand_id;
  const isArtist = event.artist_profile_id === profile.id;

  // Only the two parties may open a sponsorship.
  //
  // The lookup above is by id alone, and `sponsored_events: public read
  // confirmed` (0002) lets any signed-in user read a confirmed or completed
  // row — so a rival brand who had the URL could read this deal's budget,
  // service fee and remaining reward pool from the tiles below. The
  // participant list and terms were already gated on being a party; the money
  // was not. Found 11 Aug 2026 — see L7 in lessons.md. Audience members reach
  // events through /dashboard/discover/[id], which is the page meant to be
  // public to signed-in users.
  if (!isBrand && !isArtist) notFound();

  // The artist's own details head their fulfilment form (#58) — from their
  // own profile row, which only they (and admins) can read.
  let artistDetails: ArtistDetails | null = null;
  if (isArtist) {
    if (profile.role === "event") {
      const { data: org } = await supabase
        .from("event_organisers")
        .select("event_name, category, category_other, contact_name, contact_email, contact_phone")
        .eq("profile_id", profile.id)
        .maybeSingle<{ event_name: string | null; category: string | null; category_other: string | null } & Omit<ArtistDetails, "name" | "type">>();
      if (org) artistDetails = { ...org, name: org.event_name, type: org.category === "Other" ? org.category_other : org.category };
    } else {
      const { data: art } = await supabase
        .from("artists")
        .select("artist_name, artist_type, category, category_other, contact_name, contact_email, contact_phone")
        .eq("profile_id", profile.id)
        .maybeSingle<{ artist_name: string | null; artist_type: string | null; category: string | null; category_other: string | null } & Omit<ArtistDetails, "name" | "type">>();
      if (art) {
        artistDetails = {
          ...art,
          name: art.artist_name,
          type:
            ARTIST_TYPES.find((t) => t.value === art.artist_type)?.label ??
            (art.category === "Other" ? art.category_other : art.category),
        };
      }
    }
  }

  // The act, not the event (QA 30 Oct #7): rows matched before the fix carry
  // no artist_display_name. Read through the public views — `artists` is
  // owner-only under RLS, so the brand would get nothing from the table.
  let actName: string | null = event.artist_display_name || (isArtist ? artistDetails?.name ?? null : null);
  // The brand can look at who the artist is before choosing — and before
  // paying (client, 11 Nov): their public profile, artist or organiser.
  let actProfileHref: string | null = null;
  if (isBrand && event.artist_profile_id) {
    const [{ data: pa }, { data: po }] = await Promise.all([
      supabase.from("public_artist_profiles").select("profile_id").eq("profile_id", event.artist_profile_id).maybeSingle(),
      supabase.from("public_organiser_profiles").select("profile_id").eq("profile_id", event.artist_profile_id).maybeSingle(),
    ]);
    actProfileHref = pa
      ? `/artists/${event.artist_profile_id}`
      : po
        ? `/organisers/${event.artist_profile_id}`
        : null;
  }
  if (!actName && event.artist_profile_id) {
    const [{ data: a }, { data: o }] = await Promise.all([
      supabase
        .from("public_artist_profiles")
        .select("artist_name, stage_name")
        .eq("profile_id", event.artist_profile_id)
        .maybeSingle<{ artist_name: string | null; stage_name: string | null }>(),
      supabase
        .from("public_organiser_profiles")
        .select("event_name")
        .eq("profile_id", event.artist_profile_id)
        .maybeSingle<{ event_name: string | null }>(),
    ]);
    actName = a?.stage_name || a?.artist_name || o?.event_name || null;
  }

  // The agreed social-media commitments, for the brand (0137) — the promotional
  // part of the artist's fulfilment form only. Null until the team has it ready
  // (or on a database without 0137).
  let brandPromo: BrandPromoCommitments | null = null;
  if (isBrand) {
    const { data: promoData, error: promoError } = await supabase.rpc("brand_promo_commitments", { p_event_id: event.id });
    if (!promoError && promoData) brandPromo = promoData as BrandPromoCommitments;
  }

  // The artist's fulfilment form (0104). RLS returns it only once the team
  // has marked it ready, so "no row" means "being prepared".
  const { data: fulfilment } = isArtist
    ? await supabase
        .from("sponsored_event_fulfilment")
        .select("*")
        .eq("sponsored_event_id", event.id)
        .maybeSingle<FulfilmentForm>()
    : { data: null };

  // The artist's invoice (0121): what they uploaded for this partnership. A
  // database without 0121 reads as "nothing yet" (the query just returns no rows).
  let invoiceFiles: InvoiceFile[] = [];
  if (isArtist) {
    const { data: invRows } = await supabase
      .from("artist_files")
      .select("id, title, file_name, file_path, created_at")
      .eq("sponsored_event_id", event.id)
      .eq("kind", "invoice")
      .order("created_at", { ascending: false });
    invoiceFiles = await Promise.all(
      ((invRows ?? []) as { id: string; title: string; file_name: string; file_path: string; created_at: string }[]).map(
        async (r) => ({
          id: r.id,
          title: r.title,
          file_name: r.file_name,
          created_at: r.created_at,
          href: await signedUrlFor(r.file_path, 60 * 60, { downloadName: r.file_name }),
        }),
      ),
    );
  }

  const myAgreed = isBrand ? event.brand_agreed : event.artist_agreed;
  const otherPartyAgreed = isBrand ? event.artist_agreed : event.brand_agreed;
  const locked = event.status !== "in_progress";

  const CHANGE_REQUEST_CUTOFF_MS = 2 * 24 * 60 * 60 * 1000;
  // "Mark completed" only once the event's own calendar day has arrived — the
  // sponsorships guard (0061) refuses it before then.
  const eventDateReached =
    !event.event_date ||
    event.event_date <=
      new Intl.DateTimeFormat("en-CA", { timeZone: event.timezone || "Europe/London" }).format(new Date());
  const eventInstant = eventStartInstant({
    date: event.event_date,
    time: event.start_time,
    timeZone: event.timezone,
  });
  const withinChangeCutoff = eventInstant
    ? Date.now() > eventInstant.getTime() - CHANGE_REQUEST_CUTOFF_MS
    : false;

  // Where the event stands with its audience. The old £ tiles (service fee,
  // "available for rewards", "people this can sponsor") belonged to the cash
  // reward model and were wrong for the artist anyway — they can't read the
  // campaign's package margin. Rewards are discount codes now.
  const ticketPrice = listing?.ticket_price_gbp ?? null; // discount-cost estimate in the codes panel
  const registeredCount = participations.length;
  // Issued codes, counted from the party view (which hides who holds which).
  const codesIssuedCount = Math.max(
    rewardCodes.length,
    participations.filter((p) => p.status === "reward_released").length,
  );
  const checkedInCount = participations.filter((p) =>
    ["attendance_verified", "reward_released"].includes(p.status),
  ).length;

  const checkInUrl = attendUrl(event.attendance_qr_token);
  const checkInQr = locked && isArtist ? await qrCodeDataUrl(checkInUrl) : null;

  const proofSection = (isBrand || isArtist) && (
    <>
    {isBrand && <BrandPromoCard promo={brandPromo} />}
    <ProofUploadSection eventId={event.id} proofs={proofs} canUpload={isArtist} />
    </>
  );
  const rewardSection = (
    <RewardEngineDisplay
      eventId={event.id}
      eventReference={event.reference}
      tiers={rewardTiers}
      pool={rewardPool}
      codes={rewardCodes}
      isArtist={isArtist}
      confirmedAt={event.reward_codes_confirmed_at}
      ticketPrice={ticketPrice}
      viewerId={profile.id}
      codesDueAt={event.codes_due_at ?? null}
    />
  );

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/sponsored"
        className="inline-block text-sm text-[var(--color-brand)]"
      >
        ← Back to partnered events
      </Link>

      <PageHeader
        title={event.name}
        subtitle={[
          `Partnership ref ${event.reference}`,
          actName ? `with ${actName}` : null,
          // Which of the brand's campaigns this is for (Testing notes 6 Dec).
          campaignRow ? `for ${campaignTitle(campaignRow, `campaign ${campaignRow.reference}`)} (${campaignRow.reference})` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        action={
          cancelled ? (
            <span className="chip bg-[var(--color-pink)] text-[var(--color-accent)]">Cancelled</span>
          ) : (
            <StatusBadge status={event.status} />
          )
        }
      />

      {cancelled && (
        <div role="status" className="rounded-xl bg-[var(--color-pink)] px-5 py-4 text-sm text-[var(--color-ink)]">
          <p className="font-semibold text-[var(--color-accent)]">
            The team cancelled this partnership on {formatDateTime(event.cancelled_at)}.
          </p>
          {event.cancel_reason && <p className="mt-1">Reason: {event.cancel_reason}</p>}
          <p className="mt-1 text-[var(--color-ink-soft)]">
            Registrations, surveys and discount codes for it have stopped and everyone registered has been told.
            The team will be in touch about what happens next.
          </p>
        </div>
      )}

      {/* Where the artist's fulfilment form stands, at the top, so it can't be
          missed among the event, codes and branding cards below (QA 6 Nov). */}
      {isArtist && fulfilment?.ready_at && !fulfilment.artist_ack_at && notice !== "consented" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--color-gold)]/50 px-4 py-3 text-sm text-[var(--color-ink)]">
          <span>
            <strong>Your fulfilment form is ready</strong> — sent {formatDateTime(fulfilment.ready_at)}. Review it and give
            your consent.
          </span>
          <a href="#fulfilment" className="font-semibold text-[var(--color-brand-dark)] underline">
            Review the fulfilment form ↓
          </a>
        </div>
      )}
      {isArtist && fulfilment?.artist_ack_at && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--color-sage)]/60 px-4 py-3 text-sm text-[var(--color-olive-deep)]">
          <span>✓ Fulfilment form: you gave your consent on {formatDateTime(fulfilment.artist_ack_at)}.</span>
          <a href="#fulfilment" className="font-semibold underline">
            View the form ↓
          </a>
        </div>
      )}

      {/* An agreement that couldn't be honoured — the campaign was settled on
          another event, or this listing is already committed elsewhere. Says
          so plainly rather than appearing to do nothing (0022). */}
      {(notice === "conflict" || notice === "locked") && (
        <div className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          <p className="font-semibold">This couldn&apos;t be confirmed</p>
          <p className="mt-1">
            {reason ||
              "Another event has already been confirmed for this campaign."}
          </p>
        </div>
      )}
      {notice === "consented" && (
        <div className="rounded-xl bg-[var(--color-sage)] px-4 py-3 text-sm text-[var(--color-olive-deep)]">
          Thanks — your consent is recorded. We&apos;ve let the team know.
        </div>
      )}
      {notice === "consent-missing" && (
        <div className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          Please tick both boxes to give your consent.
        </div>
      )}
      {notice === "consent-failed" && (
        <div className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          {reason === "not_ready"
            ? "The fulfilment form isn't ready yet — the team will let you know."
            : reason === "closed"
              ? "This partnership is no longer open."
              : "We couldn't record your consent. Please try again, or contact the Live En Synergy team."}
        </div>
      )}
      {notice === "checkin-failed" && (
        <div className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]" role="alert">
          {reason === "too_early"
            ? "Check-in opens 24 hours before the event."
            : reason === "event_not_live"
              ? "This event isn't confirmed, so nobody can be checked in yet."
              : reason === "not_registered"
                ? "That registration can't be checked in."
                : "We couldn't check that person in. Please try again, or contact the Live En Synergy team."}
        </div>
      )}
      {notice === "needs-location" && (
        <div role="alert" className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          This event has no venue location yet, so it can&apos;t be confirmed. The artist adds it under My events →
          Edit, then agrees again.
        </div>
      )}
      {notice === "agree-failed" && (
        <div className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          Something went wrong recording your agreement. Please try again, or
          contact the Live En Synergy team.
        </div>
      )}

      {event.campaign_id && (
        <LiveCampaignPanel
          viewer={isBrand ? "brand" : "artist"}
          siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? ""}
          orderForm={
            isBrand
              ? brandOrderForm
                ? {
                    href: `/order-forms/${brandOrderForm.id}`,
                    label: "View order form",
                    note: ORDER_FORM_STATUS_LABELS[brandOrderForm.status as OrderFormStatus] ?? undefined,
                  }
                : null
              : {
                  href: "/dashboard/campaign-briefs",
                  label: "Campaign brief",
                  note: "The order form sections shared with you, once the brand approves it",
                }
          }
          surveys={partySurveys.map((s) => ({
            ...s,
            resultsHref: isBrand ? `/dashboard/survey-results/${s.id}` : null,
          }))}
          participants={{
            total: participations.length,
            verified: participations.filter((p) => p.status === "attendance_verified" || p.status === "reward_released").length,
            surveysCompleted: completedParticipations.size,
          }}
          codes={{
            issued: rewardCodes.filter((c) => c.status !== "void").length,
            redeemed: rewardCodes.filter((c) => c.status === "redeemed").length,
            tiers: rewardTiers.length,
            consented: !!event.reward_codes_confirmed_at,
          }}
          checkIn={isArtist && checkInQr ? { href: "#check-in", note: "Display it at the venue" } : null}
        />
      )}

      {event.banner_url && (
        <EventBanner src={event.banner_url} className="h-48 w-full rounded-2xl" />
      )}

      {/* Sponsorship management */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold">Partnership at a glance</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {isBrand && (
            <Stat label="Campaign budget" value={money(event.budget_gbp)} hint="what you committed" />
          )}
          <Stat label="Registered" value={registeredCount.toLocaleString("en-GB")} hint="audience sign-ups" />
          <Stat label="Codes issued" value={codesIssuedCount.toLocaleString("en-GB")} hint="to participants" />
          <Stat label="Checked in" value={checkedInCount.toLocaleString("en-GB")} hint="at the venue" />
          <Stat
            label="Participation deadline"
            value={
              event.participation_deadline
                ? new Date(event.participation_deadline).toLocaleString("en-GB", {
                    timeZone: UK_TIME_ZONE,
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : "—"
            }
          />
        </div>
      </div>

      {/* The artist's fulfilment form reads: your details → event →
          discount codes → branding → proof → terms (Sakshi's spec, #58). */}
      {artistDetails && <ArtistDetailsCard details={artistDetails} isOrganiser={profile.role === "event"} />}

      {/* Full event details — previously you had to leave the page for these. */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold">Event details</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Detail label="Event name" value={event.name} />
          <div>
            <Detail label="Artist / act" value={actName} />
            {actProfileHref && (
              <Link
                href={actProfileHref}
                target="_blank"
                className="mt-1 inline-block text-sm font-semibold text-[var(--color-brand-dark)] underline"
              >
                View artist profile ↗
              </Link>
            )}
          </div>
          <Detail
            label={event.start_time ? "Date & time" : "Date"}
            value={formatEventDateTime(
              {
                date: event.event_date,
                time: event.start_time,
                timeZone: event.timezone,
              },
              { weekday: true },
            )}
          />
          <Detail label="Venue" value={event.venue_details ?? listing?.venue_name ?? null} />
          <Detail
            label="Location"
            value={
              event.location ??
              [listing?.city, listing?.country].filter(Boolean).join(", ") ??
              null
            }
          />
          <Detail label="Category" value={listing?.category ?? null} />
          <Detail
            label="Capacity"
            value={listing?.capacity != null ? String(listing.capacity) : null}
          />
          <Detail
            label="Ticket price"
            value={
              listing?.ticket_price_gbp != null
                ? `£${Number(listing.ticket_price_gbp).toLocaleString("en-GB")}`
                : null
            }
          />
          {listing && (
            <Detail label="Source listing ref" value={listing.reference} />
          )}
        </dl>

        {listing?.ticket_buy_url && (
          <a
            href={listing.ticket_buy_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-sm font-semibold text-[var(--color-brand-dark)]"
          >
            Ticket page ↗
          </a>
        )}

        {listing?.sponsor_benefits && (
          <div className="mt-4">
            <p className="field-label">Benefit to partners</p>
            <p className="whitespace-pre-wrap text-sm text-[var(--color-ink-soft)]">
              {listing.sponsor_benefits}
            </p>
          </div>
        )}
      </div>

      {isArtist && rewardSection}

      {/* Promotional commitments + special terms, filled in by the team (0104). */}
      {isArtist && <FulfilmentCards form={fulfilment ?? null} />}

      {/* Consent for events the Terms card below doesn't offer it on: already
          confirmed (the form can be sent after both sides agreed — every event
          confirmed before 0104), or the artist agreed before the form was sent.
          Without this the admin's "waiting for the artist's consent" never ends.
          The database already accepts it for in_progress and confirmed events. */}
      {isArtist &&
        fulfilment &&
        (event.status === "confirmed" || (event.status === "in_progress" && myAgreed)) && (
          <div id="fulfilment-consent" className="card p-6">
            <h2 className="text-lg font-semibold">Your consent</h2>
            <FulfilmentConsent
              eventId={event.id}
              eventName={event.name}
              form={fulfilment}
              brandAgreed={event.brand_agreed}
              artistAgreed={event.artist_agreed}
              alreadyConfirmed={event.status === "confirmed"}
            />
          </div>
        )}

      {/* Branding */}
      {(event.branding_guidelines || assets.length > 0) && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold">Branding</h2>
          {event.branding_guidelines && (
            <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--color-ink-soft)]">
              {event.branding_guidelines}
            </p>
          )}
          {assets.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {assets.map((a) => (
                <figure key={a.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={a.url}
                    alt={a.description ?? ""}
                    className="h-24 w-full rounded-lg object-cover"
                  />
                  {a.description && (
                    <figcaption className="mt-1 text-xs text-[var(--color-ink-soft)]">
                      {a.description}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Terms & agreement */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold">Terms &amp; confirmation</h2>

        {/* The reward rules / partnership terms / branding guidelines /
            attendance text fields are hidden for now (3 Nov). The artist's
            commitments live in the fulfilment form above. */}
        {locked && (
          <p className="mt-2 rounded-lg bg-[var(--color-mist)] px-4 py-3 text-sm text-[var(--color-ink-soft)]">
            {event.status === "withdrawn" && event.brand_declined_at
              ? `${isBrand ? "You" : "The brand"} declined this event on ${formatDateTime(event.brand_declined_at)}${isBrand && event.brand_decline_reason ? ` — “${event.brand_decline_reason}”` : ""}. Our team will suggest another.`
              : event.status === "withdrawn"
              ? "This proposal was withdrawn — the partner confirmed a different event for the same campaign."
              : "This partnership is confirmed — both parties have agreed. To change anything, contact the Live En Synergy team."}
          </p>
        )}

        {/* Chosen before payment (client, 11 Nov): the artist isn't asked yet. */}
        {isBrand && !locked && campaignRow?.status === "awaiting_payment" && (
          <p className="mt-2 rounded-lg bg-[var(--color-gold)]/40 px-4 py-3 text-sm text-[var(--color-ink)]">
            You can agree to this event now. The artist is asked to confirm once your invoice is paid — registration
            and the survey open after that.
          </p>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <AgreeCard label="Brand" agreed={event.brand_agreed} />
          <AgreeCard label="Artist" agreed={event.artist_agreed} />
        </div>

        {/* Where the agreement stands and what happens next, in words — the two
            cards above alone only say "Pending" (Testing notes 15 Nov). */}
        {!locked && (isBrand || isArtist) && (
          <p className="mt-3 rounded-lg bg-[var(--color-mist)] px-4 py-3 text-sm text-[var(--color-ink)]" data-testid="agreement-next-step">
            {agreementNextStep({
              viewer: isBrand ? "brand" : "artist",
              brandAgreed: event.brand_agreed,
              artistAgreed: event.artist_agreed,
              campaignUnpaid: campaignRow?.status === "awaiting_payment",
              formReady: !!fulfilment?.ready_at,
            })}
          </p>
        )}

        {(isBrand || isArtist) && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!locked && isArtist && !myAgreed && (
              <div className="w-full">
                <FulfilmentConsent
                  eventId={event.id}
                  eventName={event.name}
                  form={fulfilment ?? null}
                  brandAgreed={event.brand_agreed}
                  artistAgreed={event.artist_agreed}
                />
              </div>
            )}
            {!locked && isBrand && !myAgreed && event.brand_held_at && (
              <p className="w-full rounded-xl bg-[var(--color-mist)] p-3 text-sm text-[var(--color-ink-soft)]">
                You&apos;ve accepted another event for this campaign, so this one is on hold. It comes back here if that
                one falls through.
              </p>
            )}
            {!locked && (isBrand || myAgreed) && !(isBrand && !myAgreed && event.brand_held_at) && (
              <form action={toggleAgreement}>
                <input type="hidden" name="id" value={event.id} />
                {myAgreed ? (
                  <button type="submit" className="btn btn-ghost">
                    Withdraw my agreement
                  </button>
                ) : (
                  // Agreeing when the other side already has confirms the
                  // sponsorship outright, and there's no undo — so it asks
                  // first (3 Aug standup).
                  <ConfirmSubmit
                    label="I agree to partner with this event"
                    pendingLabel="Agreeing…"
                    title={
                      otherPartyAgreed
                        ? "Confirm this sponsorship?"
                        : "Agree to partner with this event?"
                    }
                    body={
                      otherPartyAgreed ? (
                        <>
                          The other party has already agreed, so this confirms{" "}
                          <strong>{event.name}</strong> immediately.{" "}
                          <strong>This can&apos;t be undone</strong> — the terms
                          lock, and any other events suggested for this campaign
                          are withdrawn. Changing anything afterwards means
                          contacting the Live En Synergy team.
                        </>
                      ) : (
                        <>
                          You&apos;re agreeing to the terms for{" "}
                          <strong>{event.name}</strong> as they stand. The
                          partnership confirms as soon as the other party agrees
                          too, and confirmation can&apos;t be undone.
                        </>
                      )
                    }
                    confirmLabel={
                      otherPartyAgreed ? "Yes, confirm it" : "Yes, I agree"
                    }
                    danger={otherPartyAgreed}
                  />
                )}
              </form>
            )}
            {!locked && isBrand && !cancelled && <DeclineProposal eventId={event.id} eventName={event.name} />}
            <form action={contactSupport}>
              <input type="hidden" name="id" value={event.id} />
              <input type="hidden" name="event_name" value={event.name} />
              <button type="submit" className="btn btn-ghost">
                Contact Live En Synergy
              </button>
            </form>
            {/* New tab, with the reference already filled in — following the
                enquiry form used to lose which partnership you were on, and
                you'd have to remember the number (10 Aug standup). */}
            <a
              href={`/contact?ref=${encodeURIComponent(
                event.reference,
              )}&subject=${encodeURIComponent(
                `Partnership ${event.reference} — ${event.name}`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              Raise an enquiry ↗
            </a>
            {event.status === "confirmed" && eventDateReached && (
              <form action={markCompleted}>
                <input type="hidden" name="id" value={event.id} />
                <button type="submit" className="btn btn-ghost">
                  Mark completed
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* After the consent: proofs come once the artist has agreed (FB-44). */}
      {isArtist && proofSection}

      {isArtist && (event.status === "confirmed" || event.status === "completed") && (
        <ArtistInvoiceCard eventId={event.id} uploaded={invoiceFiles} />
      )}

      {/* The brand's order is unchanged; the artist's is reordered (#58). */}
      {!isArtist && proofSection}
      {!isArtist && rewardSection}

      {!cancelled && (isBrand || isArtist) && (event.status === "in_progress" || event.status === "confirmed") && (
        <CancellationRequestSection eventId={event.id} requests={cancellationRequests} />
      )}

      {locked && !cancelled && (isBrand || isArtist) && (
        <ChangeRequestSection
          eventId={event.id}
          requests={changeRequests}
          withinCutoff={withinChangeCutoff}
        />
      )}

      {/* Artist payment split is built but deliberately not shown yet —
          money-movement UI held back pending a later go-ahead. */}

      {/* Attendance check-in — artist only (Admin Portal brief, 9 Oct:
          check-in is for the audience and the artist, not the brand). */}
      {isArtist && checkInQr && (
        <div id="check-in" className="card p-6">
          <h2 className="text-lg font-semibold">Attendance check-in</h2>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Attendees check in from the app on the day when their phone is near
            the venue. Display this QR code at the venue as well — it&apos;s the
            fallback for anyone whose location isn&apos;t working (no signal,
            location turned off): scanning it checks them in.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={checkInQr}
              alt="Attendance check-in QR code"
              className="h-32 w-32 rounded-lg border border-black/10 bg-white p-2"
            />
            <div className="min-w-0">
              <p className="field-label">Check-in link</p>
              <p className="break-all text-sm text-[var(--color-brand-dark)]">
                {checkInUrl}
              </p>
              <a
                href={checkInQr}
                download="attendance-qr.png"
                className="btn btn-ghost mt-3 text-sm"
              >
                Download QR image
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Participants */}
      {(isBrand || isArtist) && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold">
            Participants ({participations.length})
            {completions.length > 0 && (
              <span className="ml-2 text-sm font-normal text-[var(--color-ink-soft)]">
                · {completedParticipations.size} survey
                {completedParticipations.size === 1 ? "" : "s"} completed
                {campaignRow?.package_participant_count != null
                  ? ` of ${campaignRow.package_participant_count} campaign places`
                  : ""}
              </span>
            )}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Anyone can register for this event. Each person answers the survey,
            receives a discount code once their response passes our check, and
            checks in on the day at the venue — from the app (their phone shares
            its location once) or by scanning the event QR code. You see totals
            only — who takes part stays private (Testing notes 7 Nov).
          </p>

          {/* Totals only, for the brand and the artist alike (Testing notes
              7 Nov; brand since QA 31 Oct M-01) — no names, no per-person rows. */}
          <dl className="mt-4 grid gap-3 sm:grid-cols-4">
            {[
              ["Registered", registeredCount],
              ["Surveys completed", completedParticipations.size],
              ["Codes issued", codesIssuedCount],
              ["Checked in", checkedInCount],
            ].map(([k, v]) => (
              <div key={k as string} className="rounded-xl bg-[var(--color-mist)] px-4 py-3">
                <dt className="text-xs text-[var(--color-ink-soft)]">{k}</dt>
                <dd className="mt-0.5 text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl bg-[var(--color-mist)] px-4 py-3">
      <p className="text-xs text-[var(--color-ink-soft)]">{label}</p>
      <p className="mt-0.5 text-lg font-semibold">{value}</p>
      {hint && (
        <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">{hint}</p>
      )}
    </div>
  );
}

function Detail({
  label,
  value,
  block,
}: {
  label: string;
  value: string | null | undefined;
  block?: boolean;
}) {
  return (
    <div className={block ? "" : undefined}>
      <dt className="field-label">{label}</dt>
      <dd
        className={`text-sm ${
          value
            ? "whitespace-pre-wrap text-[var(--color-ink)]"
            : "text-[var(--color-ink-soft)]"
        }`}
      >
        {value || "—"}
      </dd>
    </div>
  );
}

function agreementNextStep(p: {
  viewer: "brand" | "artist";
  brandAgreed: boolean;
  artistAgreed: boolean;
  campaignUnpaid: boolean;
  formReady: boolean;
}): string {
  if (p.viewer === "brand") {
    if (p.brandAgreed && !p.artistAgreed) {
      return p.campaignUnpaid
        ? "You've agreed to this event. The artist is asked to confirm once your invoice is paid."
        : "You've agreed to this event. Now waiting for the artist: they confirm after reviewing their fulfilment form, which our team is preparing. We'll tell you when they have.";
    }
    if (!p.brandAgreed && p.artistAgreed) return "The artist has agreed to this event. Review the details and agree to make the partnership live.";
    if (!p.brandAgreed) return "Review the details and agree if you'd like to partner with this event.";
    return "You've both agreed.";
  }
  if (p.brandAgreed && !p.artistAgreed) {
    return p.formReady
      ? "The brand has agreed. Review your fulfilment form below and confirm to make the partnership live."
      : "The brand has agreed. Our team is preparing your fulfilment form — we'll notify you as soon as it's ready to review and confirm. Nothing for you to do yet.";
  }
  if (!p.brandAgreed && p.artistAgreed) return "You've agreed. Now waiting for the brand to agree.";
  if (!p.brandAgreed) return "The brand hasn't agreed yet. We'll tell you as soon as they do.";
  return "You've both agreed.";
}

function AgreeCard({ label, agreed }: { label: string; agreed: boolean }) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm ${agreed ? "bg-[var(--color-sage)] text-[var(--color-olive-deep)]" : "bg-[var(--color-mint)] text-[var(--color-ink-soft)]"}`}
    >
      <span className="font-medium">{label}</span>
      <span className="font-semibold">{agreed ? "✓ Confirmed" : "Awaiting"}</span>
    </div>
  );
}

function ParticipationBtn({
  eventId,
  id,
  op,
  label,
}: {
  eventId: string;
  id: string;
  op: string;
  label: string;
}) {
  return (
    <form action={updateParticipation}>
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <button type="submit" className="btn btn-ghost text-sm">
        {label}
      </button>
    </form>
  );
}
