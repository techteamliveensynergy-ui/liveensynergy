"use server";

import { hasVenueLocation, venueMissingFor } from "@/lib/venue";
import { suggestionErrorMessage } from "@/lib/event-safety";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { netForCampaign, SPONSORED_ASSET_SLOTS } from "@/lib/constants";
import { notify, notifyAdmins } from "@/lib/notifications";
import { artistNextStep, BRAND_NEXT_STEP } from "@/lib/agreement-copy";
import { createServiceClient } from "@/lib/supabase/service";
import { uploadImage, uploadPrivateFile } from "@/lib/storage";
import { DEFAULT_TIMEZONE, eventStartInstant } from "@/lib/event-time";
import { getOrCreateSupportConversation } from "@/lib/data/messaging";
import { codeBatchText, insertPoolCodes, invalidCodesMessage } from "@/lib/data/reward-codes";
import { parseCodeBatch } from "@/lib/discount-codes";
import { ukLocalInputToIso } from "@/lib/format";

export interface SponsoredState {
  error?: string;
  message?: string;
}

function str(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  return s || null;
}
function num(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");
  return { supabase, userId: user.id };
}

/**
 * Uploads the `asset_0…asset_N` slots and records them against the sponsorship.
 * Best-effort: a creative that fails to upload shouldn't roll back a deal that
 * has already been written.
 */
async function saveBrandingAssets(
  formData: FormData,
  sponsoredEventId: string,
  userId: string,
) {
  const rows: {
    sponsored_event_id: string;
    url: string;
    description: string | null;
    uploaded_by: string;
  }[] = [];

  for (let i = 0; i < SPONSORED_ASSET_SLOTS; i++) {
    const upload = await uploadImage(
      formData.get(`asset_${i}`),
      "sponsored-assets",
    );
    if (!upload.url) continue;
    rows.push({
      sponsored_event_id: sponsoredEventId,
      url: upload.url,
      description: str(formData.get(`asset_desc_${i}`)),
      uploaded_by: userId,
    });
  }

  if (rows.length === 0) return;
  const supabase = await createClient();
  await supabase.from("sponsored_event_assets").insert(rows);
}

/**
 * Creates a sponsored-event record. Either side may initiate (27 Jul standup):
 * a brand proposes against an artist's listing, or an artist proposes against a
 * brand's open campaign brief. Whoever starts it has, by definition, agreed to
 * the terms they just typed — so their agreement flag is set and the other
 * party gets a proposal to review.
 */
export async function createSponsoredEvent(
  _prev: SponsoredState,
  formData: FormData,
): Promise<SponsoredState> {
  const { supabase, userId } = await requireUser();
  const campaignId = str(formData.get("campaign_id"));

  const { data: brand } = await supabase
    .from("brands")
    .select("id")
    .eq("profile_id", userId)
    .maybeSingle();
  const initiatedByBrand = Boolean(brand);

  const name = str(formData.get("name"));
  if (!name) return { error: "Event name is required." };

  const budget = num(formData.get("budget_gbp"));
  let brandId: string | null = brand?.id ?? null;
  let brandProfileId: string | null = initiatedByBrand ? userId : null;
  let listingId = str(formData.get("listing_id"));
  let listingOwnerId: string | null = null;

  if (listingId) {
    const { data: listing } = await supabase
      .from("event_listings")
      .select("owner_profile_id, name, venue_lat, venue_lng")
      .eq("id", listingId)
      .maybeSingle();
    listingOwnerId = listing?.owner_profile_id ?? null;
    if (listing && !hasVenueLocation(listing)) return { error: venueMissingFor(listing.name) };
  } else {
    listingId = null;
  }

  // Brand-initiated: the artist is whoever owns the listing being sponsored.
  // Artist-initiated: the artist is the caller, and the brand comes from the
  // chosen brief — resolved server-side so a posted brand_id can't spoof it.
  let artistProfileId = listingOwnerId;

  if (initiatedByBrand && campaignId) {
    const { data: campaign } = await supabase
      .from("campaigns")
      .select("status")
      .eq("id", campaignId)
      .eq("brand_id", brandId)
      .maybeSingle<{ status: string }>();
    // A campaign still awaiting payment isn't open yet. (The database refuses
    // this too — sponsored_events trigger, 0049 — this is the readable version.)
    if (campaign?.status === "awaiting_payment") {
      return {
        error:
          "This campaign opens once its invoice has been paid, so you can't propose an event against it yet.",
      };
    }
  }

  if (!initiatedByBrand) {
    artistProfileId = userId;

    if (listingId && listingOwnerId !== userId) {
      return { error: "You can only propose against your own event listing." };
    }
    if (!campaignId) {
      return {
        error: "Choose the brand's campaign brief you're proposing against.",
      };
    }

    const { data: campaign } = await supabase
      .from("open_campaigns")
      .select("brand_id, brand_profile_id")
      .eq("id", campaignId)
      .maybeSingle<{
        brand_id: string;
        brand_profile_id: string;
      }>();
    if (!campaign) {
      return { error: "That campaign is no longer open for proposals." };
    }
    brandId = campaign.brand_id;
    // Taken from the view because `brands` is owner-only under RLS — an artist
    // querying it directly gets nothing back.
    brandProfileId = campaign.brand_profile_id;
  }

  if (!brandId) redirect("/onboarding");

  const banner = await uploadImage(formData.get("banner"), "sponsored-banner");
  if (banner.error) return { error: banner.error };

  const { data: created, error } = await supabase
    .from("sponsored_events")
    .insert({
      brand_id: brandId,
      campaign_id: campaignId,
      listing_id: listingId,
      artist_profile_id: artistProfileId,
      artist_display_name: str(formData.get("artist_display_name")),
      name,
      event_date: str(formData.get("event_date")),
      start_time: str(formData.get("start_time")),
      timezone: str(formData.get("timezone")) ?? DEFAULT_TIMEZONE,
      venue_details: str(formData.get("venue_details")),
      location: str(formData.get("location")),
      budget_gbp: budget,
      // Net of the global platform fee inc VAT — the gross budget is never
      // what's available to pay out in rewards (3 Aug standup). A campaign
      // with a package margin has this replaced in the database by the
      // sponsored_events_net_budget trigger (0085): the margin isn't
      // readable from a brand or artist session (#45).
      remaining_budget_gbp: netForCampaign({ budget_gbp: budget }),
      reward_rules: str(formData.get("reward_rules")),
      terms: str(formData.get("terms")),
      banner_url: banner.url ?? null,
      branding_guidelines: str(formData.get("branding_guidelines")),
      attendance_method: str(formData.get("attendance_method")),
      participation_deadline: ukLocalInputToIso(str(formData.get("participation_deadline"))),
      // Whoever initiated has agreed to the terms they just wrote; the other
      // side reviews and agrees to confirm the deal.
      brand_agreed: initiatedByBrand,
      artist_agreed: !initiatedByBrand,
    })
    .select("id, reference")
    .single();

  if (error) return { error: suggestionErrorMessage(error.message) ?? error.message };

  await saveBrandingAssets(formData, created.id, userId);

  // Notify whichever side didn't initiate — they're the one with a proposal
  // waiting on them.
  const recipientProfileId = initiatedByBrand ? artistProfileId : brandProfileId;

  if (recipientProfileId) {
    if (initiatedByBrand) {
      // The brand proposed (so it has agreed): tell the artist, and what comes
      // next — the fulfilment form first (0124).
      const { data: brandRow } = await supabase
        .from("brands")
        .select("brand_name")
        .eq("id", brandId)
        .maybeSingle<{ brand_name: string }>();
      await notify({
        eventKey: "sponsorship.brand_agreed",
        recipientProfileId,
        link: `/dashboard/sponsored/${created.id}`,
        variables: {
          brand_name: brandRow?.brand_name ?? "A brand",
          event_name: name,
          reference: created.reference,
          next_step: artistNextStep(false),
        },
      });
      await notifyAdmins({
        eventKey: "admin.brand_agreed",
        link: `/dashboard/admin/events/sponsored/${created.id}`,
        variables: { brand_name: brandRow?.brand_name ?? "A brand", event_name: name, reference: created.reference },
      });
    } else {
      await notify({
        eventKey: "offer.proposal_received",
        recipientProfileId,
        link: `/dashboard/sponsored/${created.id}`,
        variables: {
          event_name: name,
          // Templates quote the reference (0023). Tokens that don't resolve are
          // left visible as "{{budget}}", so every one gets a real fallback
          // rather than being left undefined.
          reference: created.reference,
          budget: budget != null ? `£${budget.toLocaleString("en-GB")}` : "as agreed with our team",
          next_step: BRAND_NEXT_STEP,
        },
      });
    }
  }

  revalidatePath("/dashboard/sponsored");
  redirect(`/dashboard/sponsored/${created.id}`);
}

/**
 * Records the current party's agreement; confirms once both sides agree.
 *
 * Confirmation is final (3 Aug standup): there's no undo, so the button is
 * hidden once the deal locks and this refuses to act on anything that isn't
 * still in progress. Accepting also closes the campaign behind the deal and
 * withdraws the other events that were suggested alongside it.
 */
export async function toggleAgreement(formData: FormData) {
  const { supabase, userId } = await requireUser();
  const id = str(formData.get("id"));
  if (!id) return;

  // No pin, no confirmed (public) event. Withdrawing is always allowed, and a
  // brand may accept first; the artist, or whoever would confirm it, may not.
  const { data: pin } = await supabase
    .from("sponsored_events")
    .select("venue_lat, venue_lng, artist_profile_id, artist_agreed, brand_agreed")
    .eq("id", id)
    .maybeSingle<{
      venue_lat: number | null;
      venue_lng: number | null;
      artist_profile_id: string | null;
      artist_agreed: boolean;
      brand_agreed: boolean;
    }>();
  if (pin && !hasVenueLocation(pin)) {
    const isArtist = pin.artist_profile_id === userId;
    const mine = isArtist ? pin.artist_agreed : pin.brand_agreed;
    if (!mine && (isArtist || pin.artist_agreed)) redirect(`/dashboard/sponsored/${id}?notice=needs-location`);
  }

  // The whole decision — authorise, record the agreement, and settle the
  // campaign if that was the second one — happens inside one locked
  // transaction (0022). Doing it here meant two people agreeing to sibling
  // proposals at the same moment could both read "in progress" and both
  // confirm, leaving one campaign with two live sponsorships.
  const { data, error } = await supabase.rpc("agree_to_sponsorship", {
    p_event_id: id,
  });

  if (error) {
    console.error("[sponsored] agreement failed", error);
    redirect(`/dashboard/sponsored/${id}?notice=agree-failed`);
  }

  const result = (data ?? {}) as {
    outcome?: string;
    reason?: string | null;
    withdrawn?: {
      id: string;
      name: string;
      /** Added by 0023; absent until that migration is applied. */
      reference?: string | null;
      artist_profile_id: string | null;
    }[];
  };

  // Refused — tell them why rather than silently doing nothing.
  if (result.outcome === "conflict" || result.outcome === "locked") {
    revalidatePath(`/dashboard/sponsored/${id}`);
    redirect(
      `/dashboard/sponsored/${id}?notice=${
        result.outcome
      }&reason=${encodeURIComponent(result.reason ?? "")}`,
    );
  }
  if (result.outcome === "not_party") return;

  // brands (and the brand's profile, for its email) are owner-or-admin under
  // RLS, so an artist's session read brands = null and the brand was never
  // told (QA 30 Oct #10). agree_to_sponsorship has just proved the caller is
  // a party, so read the counterparty — and notify — with the service client,
  // as markCompleted() does.
  const notifyOpts = completionNotifyOpts();
  const reader = createServiceClient() ?? supabase;
  const { data: full } = await reader
    .from("sponsored_events")
    .select(
      "name, reference, budget_gbp, artist_profile_id, brands(profile_id, brand_name)",
    )
    .eq("id", id)
    .maybeSingle<{
      name: string;
      reference: string;
      budget_gbp: number | null;
      artist_profile_id: string | null;
      brands: { profile_id: string; brand_name: string } | null;
    }>();

  if (full) {
    const brandProfileId = full.brands?.profile_id ?? null;
    // Fallbacks matter: an unresolved token renders as literal "{{budget}}".
    const budget =
      full.budget_gbp != null
        ? `£${Number(full.budget_gbp).toLocaleString("en-GB")}`
        : "to be agreed";

    if (result.outcome === "confirmed") {
      for (const pid of [brandProfileId, full.artist_profile_id]) {
        if (pid) {
          await notify(
            {
              eventKey: "sponsorship.confirmed",
              recipientProfileId: pid,
              link: `/dashboard/sponsored/${id}`,
              variables: {
                event_name: full.name,
                reference: full.reference,
                // The package value is the brand's, not the artist's (7 Nov).
                budget: pid === brandProfileId ? budget : "as agreed with our team",
              },
            },
            notifyOpts,
          );
        }
      }

      // Whoever else was in the running for this campaign. Their references
      // come back from the RPC (0023) rather than being looked up here — the
      // withdrawn proposals belong to *other* artists, so under RLS this
      // caller reads nothing for them.
      for (const loser of result.withdrawn ?? []) {
        if (!loser.artist_profile_id) continue;
        await notify(
          {
            eventKey: "sponsorship.withdrawn",
            recipientProfileId: loser.artist_profile_id,
            link: `/dashboard/sponsored/${loser.id}`,
            variables: {
              event_name: loser.name,
              reference: loser.reference ?? "—",
            },
          },
          notifyOpts,
        );
      }
    } else if (
      result.outcome === "agreed" &&
      brandProfileId === userId
    ) {
      // The brand agreed first. The artist is told what happens next — unless
      // the campaign is still unpaid, when they can't see the event yet (0118;
      // the payment trigger tells them then). The team is told either way: it's
      // their cue to prepare the fulfilment form.
      const { data: ev } = await reader
        .from("sponsored_events")
        .select("campaign_id")
        .eq("id", id)
        .maybeSingle<{ campaign_id: string | null }>();
      let unpaid = false;
      if (ev?.campaign_id) {
        const { data: camp } = await reader
          .from("campaigns")
          .select("status")
          .eq("id", ev.campaign_id)
          .maybeSingle<{ status: string }>();
        unpaid = camp?.status === "awaiting_payment";
      }
      if (full.artist_profile_id && !unpaid) {
        const { data: form } = await reader
          .from("sponsored_event_fulfilment")
          .select("ready_at")
          .eq("sponsored_event_id", id)
          .maybeSingle<{ ready_at: string | null }>();
        await notify(
          {
            eventKey: "sponsorship.brand_agreed",
            recipientProfileId: full.artist_profile_id,
            link: `/dashboard/sponsored/${id}`,
            variables: {
              brand_name: full.brands?.brand_name ?? "The brand",
              event_name: full.name,
              reference: full.reference,
              next_step: artistNextStep(!!form?.ready_at),
            },
          },
          notifyOpts,
        );
      }
      await notifyAdmins(
        {
          eventKey: "admin.brand_agreed",
          link: `/dashboard/admin/events/sponsored/${id}`,
          variables: { brand_name: full.brands?.brand_name ?? "The brand", event_name: full.name, reference: full.reference },
        },
        notifyOpts,
      );
    } else if (
      result.outcome === "agreed" &&
      full.artist_profile_id === userId &&
      brandProfileId
    ) {
      await notify(
        {
          eventKey: "sponsorship.artist_agreed",
          recipientProfileId: brandProfileId,
          link: `/dashboard/sponsored/${id}`,
          variables: { event_name: full.name, reference: full.reference },
        },
        notifyOpts,
      );
    }
  }

  revalidatePath(`/dashboard/sponsored/${id}`);
  revalidatePath("/dashboard/sponsored");
  // The brand can accept from the dashboard's Proposed events panel (0144).
  revalidatePath("/dashboard");
}

/**
 * Parties can edit shared terms / reward rules while the deal is in progress.
 *
 * Once it's confirmed the terms are what both sides signed up to, so edits are
 * refused here as well as hidden in the UI — otherwise one party could change
 * the deal after the other agreed to it. Contact the team to change a
 * confirmed sponsorship.
 */
export async function updateSponsoredEvent(formData: FormData) {
  const { supabase } = await requireUser();
  const id = str(formData.get("id"));
  if (!id) return;

  const { data: current } = await supabase
    .from("sponsored_events")
    .select("status")
    .eq("id", id)
    .maybeSingle<{ status: string }>();
  if (!current || current.status !== "in_progress") return;

  await supabase
    .from("sponsored_events")
    .update({
      terms: str(formData.get("terms")),
      reward_rules: str(formData.get("reward_rules")),
      branding_guidelines: str(formData.get("branding_guidelines")),
      attendance_method: str(formData.get("attendance_method")),
      participation_deadline: ukLocalInputToIso(str(formData.get("participation_deadline"))),
    })
    .eq("id", id);
  revalidatePath(`/dashboard/sponsored/${id}`);
}

/**
 * "Contact Live En Synergy" from a sponsorship — the only route to changing a
 * confirmed deal, since neither party can edit it unilaterally.
 */
export async function contactSupport(formData: FormData) {
  const { userId } = await requireUser();
  const id = str(formData.get("id"));
  const eventName = str(formData.get("event_name")) ?? "a partnership";

  const conversationId = await getOrCreateSupportConversation({
    userProfileId: userId,
    subject: `Partnership: ${eventName}`,
  });

  if (!conversationId) {
    // No admin account exists to route this to — fall back to the contact form.
    redirect("/contact");
  }

  await notifyAdmins({
    eventKey: "message.received",
    link: `/dashboard/messages?c=${conversationId}`,
    variables: { sender_name: "A user", event_name: eventName },
  });

  if (id) revalidatePath(`/dashboard/sponsored/${id}`);
  redirect(`/dashboard/messages?c=${conversationId}&notice=support`);
}

/**
 * The artist's final consent to the fulfilment form (0104). It replaces the
 * artist's old "I agree" button: the consent is recorded (and logged as
 * evidence, 0080), then the artist's agreement to the partnership goes through
 * the same locked RPC as before (toggleAgreement), so conflicts and
 * confirmation behave exactly as they did.
 */
export async function giveFulfilmentConsent(formData: FormData) {
  const { supabase, userId } = await requireUser();
  const id = str(formData.get("id"));
  if (!id) return;

  if (formData.get("consent_commitments") !== "on" || formData.get("consent_terms") !== "on") {
    redirect(`/dashboard/sponsored/${id}?notice=consent-missing#fulfilment`);
  }

  const { data: outcome, error } = await supabase.rpc("acknowledge_fulfilment_form", { p_event_id: id });
  if (error || (outcome !== "ok" && outcome !== "already")) {
    if (error) console.error("[sponsored] fulfilment consent failed", error);
    redirect(`/dashboard/sponsored/${id}?notice=consent-failed&reason=${encodeURIComponent(String(outcome ?? ""))}#fulfilment`);
  }

  const { data: ev } = await supabase
    .from("sponsored_events")
    .select("name, reference, status, artist_agreed")
    .eq("id", id)
    .eq("artist_profile_id", userId)
    .maybeSingle<{ name: string; reference: string | null; status: string; artist_agreed: boolean }>();

  if (outcome === "ok") {
    const variables = { event_name: ev?.name ?? "your partnership", reference: ev?.reference ?? "" };
    await notify({
      eventKey: "fulfilment.acknowledged",
      recipientProfileId: userId,
      link: `/dashboard/sponsored/${id}#fulfilment`,
      variables,
    });
    await notifyAdmins({
      eventKey: "admin.fulfilment_acknowledged",
      link: `/dashboard/admin/events/sponsored/${id}#fulfilment`,
      variables,
    });
  }

  // The consent is also the artist's agreement. toggleAgreement redirects on
  // a conflict, which is the message the artist should see.
  if (ev && ev.status === "in_progress" && !ev.artist_agreed) {
    await toggleAgreement(formData);
  }

  revalidatePath(`/dashboard/sponsored/${id}`);
  revalidatePath(`/dashboard/admin/events/sponsored/${id}`);
  redirect(`/dashboard/sponsored/${id}?notice=consented#fulfilment`);
}

/** The other party's profile (for their email) isn't readable under the caller's RLS. */
function completionNotifyOpts() {
  const client = createServiceClient();
  return client ? { client } : {};
}

export async function markCompleted(formData: FormData) {
  const { supabase } = await requireUser();
  const id = str(formData.get("id"));
  if (!id) return;
  const { data: done } = await supabase
    .from("sponsored_events")
    .update({ status: "completed" })
    .eq("id", id)
    .neq("status", "completed")
    .select("name, artist_profile_id, brand_id, brands(profile_id)")
    .maybeSingle<{
      name: string;
      artist_profile_id: string | null;
      brand_id: string | null;
      brands: { profile_id: string } | null;
    }>();
  if (done) {
    // An artist's session can't read brands (owner/admin RLS), so the embed
    // comes back null and the brand was never told (QA 30 Oct #10).
    let brandProfileId = done.brands?.profile_id ?? null;
    const service = createServiceClient();
    if (!brandProfileId && done.brand_id && service) {
      const { data: b } = await service
        .from("brands")
        .select("profile_id")
        .eq("id", done.brand_id)
        .maybeSingle<{ profile_id: string }>();
      brandProfileId = b?.profile_id ?? null;
    }
    for (const recipient of [brandProfileId, done.artist_profile_id]) {
      if (!recipient) continue;
      await notify({
        eventKey: "sponsorship.completed",
        recipientProfileId: recipient,
        link: `/dashboard/sponsored/${id}`,
        variables: { event_name: done.name },
      }, completionNotifyOpts());
    }
  }
  revalidatePath(`/dashboard/sponsored/${id}`);
  revalidatePath("/dashboard/sponsored");
}

// --- Organiser-side participant management --------------------------------

/**
 * The artist checks a participant in by hand (only `op=verify`).
 *
 * Not on any screen at the moment: since Testing notes 7 Nov the artist sees
 * totals only, never individual attendees, so manual check-in is the team's
 * ("Mark checked in" on the admin event page). Kept correct for when it comes
 * back: it goes through artist_check_in_participant() (0126), which checks the
 * caller is this event's artist and no longer requires `selected` (retired on
 * 7 Nov) — the old direct update was refused by the participations guard for
 * everyone registered since, and nothing on screen said so.
 *
 * Selection and rejection have no branch here at all: who takes part isn't
 * the brand's or the artist's decision, and a hidden control isn't
 * authorisation.
 */
export async function updateParticipation(formData: FormData) {
  const { supabase } = await requireUser();
  const id = str(formData.get("id"));
  const eventId = str(formData.get("event_id"));
  const op = str(formData.get("op"));
  if (!id || op !== "verify") return;

  const { data, error } = await supabase.rpc("artist_check_in_participant", {
    p_participation_id: id,
  });
  const out = (data ?? {}) as { result?: string; event_name?: string; audience_profile_id?: string };
  if (error) console.error("[updateParticipation] rpc failed", error.message);
  const result = error ? "error" : (out.result ?? "error");

  if (result === "verified" && out.audience_profile_id) {
    await notify({
      eventKey: "participation.verified",
      recipientProfileId: out.audience_profile_id,
      link: "/dashboard/participations",
      variables: { event_name: out.event_name ?? "your event" },
    }, (() => {
      // The attendee's email isn't readable from the artist's session.
      const client = createServiceClient();
      return client ? { client } : {};
    })());
  }

  if (eventId) {
    revalidatePath(`/dashboard/sponsored/${eventId}`);
    if (result !== "verified" && result !== "already") {
      redirect(`/dashboard/sponsored/${eventId}?notice=checkin-failed&reason=${encodeURIComponent(result)}`);
    }
  }
}

// --- New-model additions: proofs, change requests, artist reports, rewards -

interface PartyRow {
  name: string;
  reference: string | null;
  event_date: string | null;
  start_time: string | null;
  timezone: string;
  brand_id: string | null;
  artist_profile_id: string | null;
}

/** Confirms the caller is one of the two parties on this sponsorship. */
async function loadPartyEvent(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  eventId: string,
  userId: string,
) {
  const [{ data: event }, { data: brand }] = await Promise.all([
    supabase
      .from("sponsored_events")
      .select("name, reference, event_date, start_time, timezone, brand_id, artist_profile_id")
      .eq("id", eventId)
      .maybeSingle<PartyRow>(),
    supabase.from("brands").select("id").eq("profile_id", userId).maybeSingle(),
  ]);
  if (!event) return null;
  const isBrand = brand && event.brand_id === brand.id;
  const isArtist = event.artist_profile_id === userId;
  if (!isBrand && !isArtist) return null;
  return { event, isBrand, isArtist };
}

const PROOF_PURPOSE: Record<string, string> = {
  social_mention: "sponsored-proof-social",
  onsite_branding: "sponsored-proof-branding",
};

export async function uploadEventProof(
  _prev: SponsoredState,
  formData: FormData,
): Promise<SponsoredState> {
  const { supabase, userId } = await requireUser();
  const eventId = str(formData.get("id"));
  const proofType = str(formData.get("proof_type"));
  if (!eventId || !proofType || !PROOF_PURPOSE[proofType]) {
    return { error: "Missing partnership or proof type." };
  }

  const party = await loadPartyEvent(supabase, eventId, userId);
  if (!party) return { error: "You're not a party to this partnership." };

  // A screenshot, or a link to the live post (0104 spec: "proof of social
  // media … increase the option to add more"). The link wins if both are given.
  const rawLink = str(formData.get("link"));
  let proofUrl: string | null = null;
  if (rawLink) {
    const link = /^https?:\/\//i.test(rawLink) ? rawLink : `https://${rawLink}`;
    try {
      proofUrl = new URL(link).toString();
    } catch {
      return { error: "That link doesn't look right. Paste the full address of the post." };
    }
  } else {
    const upload = await uploadImage(formData.get("file"), PROOF_PURPOSE[proofType]);
    if (upload.error) return { error: upload.error };
    proofUrl = upload.url ?? null;
  }
  if (!proofUrl) return { error: "Paste a link to the post or choose a screenshot." };

  const { error } = await supabase.from("sponsored_event_proofs").insert({
    sponsored_event_id: eventId,
    proof_type: proofType,
    url: proofUrl,
    description: str(formData.get("description")),
    uploaded_by: userId,
  });
  if (error) return { error: error.message };

  await notifyAdmins({
    eventKey: "admin.sponsored_proof_submitted",
    link: `/dashboard/admin/events/sponsored/${eventId}`,
    variables: {
      event_name: party.event.name,
      proof_type: proofType === "social_mention" ? "social mention" : "onsite branding",
    },
  });
  // And a receipt to whoever sent it (in-app + email).
  await notify({
    eventKey: "fulfilment.proof_received",
    recipientProfileId: userId,
    link: `/dashboard/sponsored/${eventId}`,
    variables: {
      event_name: party.event.name,
      reference: party.event.reference ?? "—",
      proof_type: proofType === "social_mention" ? "social mention" : "onsite branding",
    },
  });

  revalidatePath(`/dashboard/sponsored/${eventId}`);
  return {};
}

const CHANGE_REQUEST_CUTOFF_MS = 2 * 24 * 60 * 60 * 1000;

export async function requestEventChange(
  _prev: SponsoredState,
  formData: FormData,
): Promise<SponsoredState> {
  const { supabase, userId } = await requireUser();
  const eventId = str(formData.get("id"));
  const summary = str(formData.get("summary"));
  if (!eventId || !summary) return { error: "Describe the change you're asking for." };

  const party = await loadPartyEvent(supabase, eventId, userId);
  if (!party) return { error: "You're not a party to this partnership." };

  const instant = eventStartInstant({
    date: party.event.event_date,
    time: party.event.start_time,
    timeZone: party.event.timezone,
  });
  if (instant && Date.now() > instant.getTime() - CHANGE_REQUEST_CUTOFF_MS) {
    return {
      error: "This event is within 2 days — changes this close in need to go through Contact Live En Synergy instead.",
    };
  }

  const { error } = await supabase.from("sponsored_event_change_requests").insert({
    sponsored_event_id: eventId,
    requested_by: userId,
    summary,
  });
  if (error) return { error: error.message };

  await notifyAdmins({
    eventKey: "admin.sponsored_change_requested",
    link: `/dashboard/admin/events/sponsored/${eventId}`,
    variables: { event_name: party.event.name, summary },
  });

  revalidatePath(`/dashboard/sponsored/${eventId}`);
  return {};
}

export async function submitTicketSalesReport(
  _prev: SponsoredState,
  formData: FormData,
): Promise<SponsoredState> {
  const { supabase, userId } = await requireUser();
  const eventId = str(formData.get("id"));
  if (!eventId) return { error: "Missing partnership." };

  const party = await loadPartyEvent(supabase, eventId, userId);
  if (!party?.isArtist) {
    return { error: "Only the artist on this partnership can submit a sales report." };
  }

  const upload = await uploadPrivateFile(
    formData.get("file"),
    "artist-sales-report",
  );
  if (upload.error) return { error: upload.error };

  const { error } = await supabase.from("ticket_sales_reports").insert({
    sponsored_event_id: eventId,
    submitted_by: userId,
    tickets_sold: num(formData.get("tickets_sold")),
    gross_revenue_gbp: num(formData.get("gross_revenue_gbp")),
    report_file_path: upload.path ?? null,
    report_file_name: upload.name ?? null,
    notes: str(formData.get("notes")),
  });
  if (error) return { error: error.message };

  await notifyAdmins({
    eventKey: "admin.ticket_sales_report_submitted",
    link: `/dashboard/admin/events/sponsored/${eventId}`,
    variables: { event_name: party.event.name, artist_name: "The artist" },
  });

  revalidatePath(`/dashboard/sponsored/${eventId}`);
  return {};
}

/** Participant marks their own reward code redeemed — via the narrow
 * redeem_reward_code() RPC, not a direct table write (see 0027). */
export async function selfReportRewardCodeRedeemed(formData: FormData) {
  const { supabase } = await requireUser();
  const codeId = str(formData.get("code_id"));
  if (!codeId) return;

  const { data: ok } = await supabase.rpc("redeem_reward_code", {
    p_code_id: codeId,
  });
  if (!ok) return;

  const { data: reward } = await supabase
    .from("reward_codes")
    .select("code, sponsored_events(name)")
    .eq("id", codeId)
    .maybeSingle<{ code: string; sponsored_events: { name: string } | null }>();

  if (reward) {
    await notifyAdmins({
      eventKey: "admin.reward_code_redeemed",
      link: "/dashboard/admin/participants",
      variables: {
        event_name: reward.sponsored_events?.name ?? "an event",
        reference: reward.code,
        code: reward.code,
      },
    });
  }

  revalidatePath("/dashboard/rewards");
}

// --- Discount codes (0045): artist review, own codes, consent ---------------

export interface DiscountCodeState {
  error?: string;
  message?: string;
}

/** The artist on this sponsorship, or null. The brand only ever reads. */
async function requireEventArtist(eventId: string) {
  const { supabase, userId } = await requireUser();
  const { data } = await supabase
    .from("sponsored_events")
    .select("id, name, reference, artist_profile_id, reward_codes_confirmed_at")
    .eq("id", eventId)
    .maybeSingle<{
      id: string;
      name: string;
      reference: string;
      artist_profile_id: string | null;
      reward_codes_confirmed_at: string | null;
    }>();
  if (!data || data.artist_profile_id !== userId) return null;
  return { supabase, userId, event: data };
}

/** The artist hands over their own codes (and optional ID numbers) for a
 * unique-per-person tier — the meeting's second phase of code supply. */
export async function artistUploadPoolCodes(
  _prev: DiscountCodeState,
  formData: FormData,
): Promise<DiscountCodeState> {
  const eventId = str(formData.get("event_id"));
  const tierId = str(formData.get("tier_id"));
  if (!eventId || !tierId) return { error: "Missing tier." };
  const ctx = await requireEventArtist(eventId);
  if (!ctx) return { error: "Only the artist on this partnership can add codes." };
  if (ctx.event.reward_codes_confirmed_at) {
    return { error: "You've already confirmed these codes — ask the team to reopen them to make changes." };
  }

  const { data: tier } = await ctx.supabase
    .from("sponsored_event_reward_tiers")
    .select("id, distribution_model")
    .eq("id", tierId)
    .eq("sponsored_event_id", eventId)
    .maybeSingle<{ id: string; distribution_model: string }>();
  if (!tier || tier.distribution_model !== "unique") {
    return { error: "Codes can only be added to a “unique code per person” tier." };
  }

  const parsed = parseCodeBatch(await codeBatchText(formData));
  if (parsed.invalid.length > 0) return { error: invalidCodesMessage(parsed.invalid) };
  if (parsed.codes.length === 0) return { error: "Paste at least one code, or choose a CSV file." };

  const res = await insertPoolCodes(ctx.supabase, {
    eventId,
    tierId,
    source: "uploaded",
    rows: parsed.codes,
    createdBy: ctx.userId,
  });
  if (res.error) return { error: res.error };

  revalidatePath(`/dashboard/sponsored/${eventId}`);
  revalidatePath(`/dashboard/admin/events/sponsored/${eventId}`);
  return {
    message: `Added ${res.added} code${res.added === 1 ? "" : "s"}${
      res.skipped > 0 ? ` (${res.skipped} already on this event, skipped)` : ""
    }.`,
  };
}

/** Removes one of the artist's own, not-yet-assigned codes. RLS limits the
 * delete to exactly that; the freeze trigger stops it after consent. */
export async function artistRemovePoolCode(formData: FormData) {
  const eventId = str(formData.get("event_id"));
  const id = str(formData.get("id"));
  if (!eventId || !id) return;
  const ctx = await requireEventArtist(eventId);
  if (!ctx) return;
  await ctx.supabase
    .from("reward_code_pool")
    .delete()
    .eq("id", id)
    .eq("sponsored_event_id", eventId)
    .eq("created_by", ctx.userId)
    .is("assigned_at", null);
  revalidatePath(`/dashboard/sponsored/${eventId}`);
}

const CONFIRM_REFUSALS: Record<string, string> = {
  forbidden: "Only the artist on this partnership can confirm its discount codes.",
  already_confirmed: "You've already confirmed these codes.",
  no_tiers: "The team hasn't set up any discount codes for this event yet.",
  shared_code_missing: "A shared-code tier has no code yet — the team needs to add it before you confirm.",
  pool_empty: "A unique-code tier has no codes yet — add your codes (or ask the team to generate them) first.",
};

/** The artist's formal consent. After this the setup is frozen and codes can
 * be issued; only an admin can reopen it (25 Sep standup). */
export async function confirmRewardCodes(
  _prev: DiscountCodeState,
  formData: FormData,
): Promise<DiscountCodeState> {
  const eventId = str(formData.get("event_id"));
  if (!eventId) return { error: "Missing partnership." };
  if (formData.get("consent") !== "on") {
    return { error: "Tick the box to confirm you agree to these discount codes." };
  }
  // The two extra confirmations from Sakshi's fulfilment doc (2 Nov): codes
  // tested before launch, and the team told promptly of redemption problems.
  if (formData.get("consent_tested") !== "on" || formData.get("consent_inform") !== "on") {
    return { error: "Tick all three confirmations to confirm these discount codes." };
  }
  const ctx = await requireEventArtist(eventId);
  if (!ctx) return { error: CONFIRM_REFUSALS.forbidden };

  const { data: outcome, error } = await ctx.supabase.rpc("confirm_reward_codes", {
    p_event_id: eventId,
  });
  if (error) return { error: error.message };
  if (outcome !== "confirmed") {
    return { error: CONFIRM_REFUSALS[outcome as string] ?? "Couldn't confirm the codes." };
  }
  // Never report success unless the row actually changed (QA 30 Oct #2:
  // "reverts silently").
  const { data: after } = await ctx.supabase
    .from("sponsored_events")
    .select("reward_codes_confirmed_at")
    .eq("id", eventId)
    .maybeSingle<{ reward_codes_confirmed_at: string | null }>();
  if (!after?.reward_codes_confirmed_at) {
    return { error: "Your confirmation didn't save. Please try again, or message the team." };
  }

  await notifyAdmins({
    eventKey: "admin.reward_codes_confirmed",
    link: `/dashboard/admin/events/sponsored/${eventId}#discount-codes`,
    variables: { event_name: ctx.event.name, reference: ctx.event.reference },
  });

  // The codes status shows on the artist's home, the partnered-events list,
  // the brand's live campaign and every admin campaign/event screen — all of
  // them, not just this page, or they keep saying "awaiting the artist" (L6).
  revalidatePath("/dashboard", "layout");
  return {
    message:
      "Confirmed — the team can now issue these codes. Registration opens when the team opens the campaign to the audience.",
  };
}

/**
 * Ask the team to cancel this partnership (0114). Only the team can cancel —
 * it stops registrations and surveys, tells everyone and starts any refund —
 * so a party's request goes to the admins, with the reason.
 */
export async function requestEventCancellation(
  _prev: SponsoredState,
  formData: FormData,
): Promise<SponsoredState> {
  const { supabase } = await requireUser();
  const eventId = str(formData.get("id"));
  const reason = str(formData.get("reason"));
  if (!eventId) return { error: "Missing partnership." };
  if (!reason || reason.length < 10) return { error: "Please tell the team why (at least a sentence)." };

  const { error } = await supabase.rpc("request_event_cancellation", {
    p_event_id: eventId,
    p_reason: reason,
  });
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/sponsored/${eventId}`);
  return { message: "Sent. The team will look at it and get back to you — nothing changes until they do." };
}

export interface DeclineProposalState {
  error?: string;
}

/**
 * The brand declines an event the team proposed for its campaign (Testing
 * notes 6 Dec, 0139). brand_decline_proposal() checks it's the brand's own
 * proposal, still being agreed, and that a reason was given; it withdraws the
 * proposal and frees the listing. The team is told (with the reason) so they
 * can suggest another; the artist only if they could see the proposal.
 */
export async function declineProposal(_prev: DeclineProposalState, formData: FormData): Promise<DeclineProposalState> {
  const { supabase } = await requireUser();
  const id = str(formData.get("event_id"));
  const reason = String(formData.get("reason") ?? "").trim();
  if (!id) return { error: "Something went wrong — reload the page and try again." };
  if (!reason) return { error: "Please tell us why you're declining this event." };

  const { data, error } = await supabase.rpc("brand_decline_proposal", { p_event_id: id, p_reason: reason });
  if (error) return { error: error.message };
  const r = data as {
    reference: string;
    event_name: string;
    campaign_id: string | null;
    campaign_reference: string | null;
    brand_name: string | null;
    artist_profile_id: string | null;
  };

  await notifyAdmins({
    eventKey: "admin.brand_declined_event",
    link: r.campaign_id ? `/dashboard/admin/campaigns/${r.campaign_id}` : `/dashboard/admin/events/sponsored/${id}`,
    variables: {
      brand_name: r.brand_name ?? "The brand",
      event_name: r.event_name,
      reference: r.reference,
      campaign_reference: r.campaign_reference ?? "their campaign",
      reason,
    },
  });
  if (r.artist_profile_id) {
    await notify({
      eventKey: "sponsorship.brand_declined",
      recipientProfileId: r.artist_profile_id,
      link: "/dashboard/sponsored",
      variables: { event_name: r.event_name, reference: r.reference },
    });
  }

  revalidatePath("/dashboard/sponsored");
  revalidatePath(`/dashboard/sponsored/${id}`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/campaigns", "layout");
  redirect(`/dashboard/sponsored/${id}?declined=1`);
}
