"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { notify } from "@/lib/notifications";
import { uploadImage } from "@/lib/storage";
import { assessProfile } from "@/lib/profile-completeness";
import { normaliseUrl } from "@/lib/urls";
import { DEFAULT_TIMEZONE } from "@/lib/event-time";
import { listingErrorMessage } from "@/lib/event-safety";
import { hasVenueLocation, VENUE_REQUIRED, venueFromForm } from "@/lib/venue";

export interface ListingState {
  error?: string;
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

async function currentContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");
  return { supabase, userId: user.id };
}

/**
 * Builds the listing column payload from the submitted form, and reports the
 * first bad field. The ticket link is normalised rather than stored verbatim —
 * see `@/lib/urls`.
 */
function listingPayload(formData: FormData) {
  const ticket = normaliseUrl(
    formData.get("ticket_buy_url"),
    "The ticket buying link",
  );
  // The venue's coordinates (0126) — what in-app check-in measures from.
  const { venue, error: venueError } = venueFromForm(formData);

  return {
    error: ticket.error ?? venueError ?? (hasVenueLocation(venue) ? undefined : VENUE_REQUIRED),
    payload: {
      ...venue,
      name: str(formData.get("name")),
      event_date: str(formData.get("event_date")),
      start_time: str(formData.get("start_time")),
      end_time: str(formData.get("end_time")),
      audience_description: str(formData.get("audience_description"))?.slice(0, 1000) ?? null,
      timezone: str(formData.get("timezone")) ?? DEFAULT_TIMEZONE,
      venue_name: str(formData.get("venue_name")),
      city: str(formData.get("city")),
      // Venue postcode (Testing notes 6 Dec, 0139) — upper-cased, single spaces.
      postcode: str(formData.get("postcode"))?.toUpperCase().replace(/\s+/g, " ").slice(0, 12) ?? null,
      country: str(formData.get("country")),
      category: str(formData.get("category")),
      capacity: num(formData.get("capacity")),
      ticket_price_gbp: num(formData.get("ticket_price_gbp")),
      ticket_buy_url: ticket.url,
      budget_range: str(formData.get("budget_range")),
      existing_sponsors: str(formData.get("existing_sponsors")),
      sponsor_benefits: str(formData.get("sponsor_benefits")),
      // "available" checkbox → publish immediately, else keep as draft
      status: formData.get("make_available") ? "available" : "draft",
    },
  };
}

export async function createListing(
  _prev: ListingState,
  formData: FormData,
): Promise<ListingState> {
  const { supabase, userId } = await currentContext();
  const { payload, error: fieldError } = listingPayload(formData);
  if (fieldError) return { error: fieldError };
  if (!payload.name) return { error: "Event name is required." };

  // Link the owning artist / organiser record if it exists.
  const [{ data: artist }, { data: organiser }] = await Promise.all([
    supabase.from("artists").select("*").eq("profile_id", userId).maybeSingle(),
    supabase
      .from("event_organisers")
      .select("*")
      .eq("profile_id", userId)
      .maybeSingle(),
  ]);

  // The page hides the form when the profile is incomplete; this is the
  // matching server-side rule, so the check can't be skipped by posting
  // directly to the action.
  const role = artist ? "artist" : "event";
  const { blocking } = assessProfile(role, artist ?? organiser);
  if (blocking.length > 0) {
    return {
      error: `Complete your profile first — still missing: ${blocking
        .map((f) => f.label)
        .join(", ")}.`,
    };
  }

  const image = await uploadImage(formData.get("image"), "event");
  if (image.error) return { error: image.error };

  const { error } = await supabase.from("event_listings").insert({
    ...payload,
    image_url: image.url ?? null,
    owner_profile_id: userId,
    artist_id: artist?.id ?? null,
    organiser_id: organiser?.id ?? null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/events");
  redirect("/dashboard/events");
}

export async function updateListing(
  _prev: ListingState,
  formData: FormData,
): Promise<ListingState> {
  const { supabase, userId } = await currentContext();
  const id = str(formData.get("id"));
  if (!id) return { error: "Missing listing id." };

  const { payload, error: fieldError } = listingPayload(formData);
  if (fieldError) return { error: fieldError };
  if (!payload.name) return { error: "Event name is required." };

  // A matched or closed listing keeps its status: the form's "available"
  // checkbox only switches between draft and available. Before, saving any
  // edit to a matched listing silently put it back to draft (13 Oct).
  const { data: current } = await supabase
    .from("event_listings")
    .select("status")
    .eq("id", id)
    .eq("owner_profile_id", userId)
    .maybeSingle();
  if (!current) return { error: "Event not found." };
  const { status, ...rest } = payload;
  const fields =
    current.status === "matched" || current.status === "closed" ? rest : { ...rest, status };

  const image = await uploadImage(formData.get("image"), "event");
  if (image.error) return { error: image.error };

  const { error } = await supabase
    .from("event_listings")
    // Leaving the picker empty keeps the existing artwork.
    .update(image.url ? { ...fields, image_url: image.url } : fields)
    .eq("id", id)
    .eq("owner_profile_id", userId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/events");
  redirect("/dashboard/events");
}

export async function deleteListing(formData: FormData) {
  const { supabase, userId } = await currentContext();
  const id = str(formData.get("id"));
  if (!id) return;
  // The database refuses a listing in (or with) a partnership — 0114. Say why
  // instead of the button appearing to do nothing.
  const { data, error } = await supabase
    .from("event_listings")
    .delete()
    .eq("id", id)
    .eq("owner_profile_id", userId)
    .select("id");
  revalidatePath("/dashboard/events");
  if (error) {
    redirect(`/dashboard/events?error=${encodeURIComponent(listingErrorMessage(error.message) ?? error.message)}`);
  }
  redirect(data?.length ? "/dashboard/events?notice=deleted" : "/dashboard/events");
}

/**
 * Archive (or restore) a listing: hidden from sponsors and from the owner's
 * list, kept for its partnership history. Refused while a partnership is live.
 */
export async function archiveListing(formData: FormData) {
  const { supabase, userId } = await currentContext();
  const id = str(formData.get("id"));
  if (!id) return;
  const restore = formData.get("restore") === "1";
  const { error } = await supabase
    .from("event_listings")
    .update(restore ? { archived_at: null, status: "draft" } : { archived_at: new Date().toISOString(), status: "closed" })
    .eq("id", id)
    .eq("owner_profile_id", userId);
  revalidatePath("/dashboard/events");
  if (error) {
    redirect(`/dashboard/events?error=${encodeURIComponent(listingErrorMessage(error.message) ?? error.message)}`);
  }
  redirect(`/dashboard/events?notice=${restore ? "restored" : "archived"}`);
}

/** Toggle a listing between draft and available. */
export async function toggleListingStatus(formData: FormData) {
  const { supabase, userId } = await currentContext();
  const id = str(formData.get("id"));
  const next = str(formData.get("next_status"));
  // Publish / unpublish only moves between draft and available; a matched or
  // closed listing is left alone (it would otherwise reopen to sponsors).
  if (!id || (next !== "draft" && next !== "available")) return;
  if (next === "available") {
    const { data: pin } = await supabase
      .from("event_listings")
      .select("venue_lat, venue_lng")
      .eq("id", id)
      .eq("owner_profile_id", userId)
      .maybeSingle<{ venue_lat: number | null; venue_lng: number | null }>();
    if (!hasVenueLocation(pin)) redirect(`/dashboard/events?error=${encodeURIComponent(VENUE_REQUIRED)}`);
  }
  const { data: updated, error } = await supabase
    .from("event_listings")
    .update({ status: next })
    .eq("id", id)
    .eq("owner_profile_id", userId)
    .in("status", ["draft", "available"])
    .select("name")
    .maybeSingle();
  if (error) {
    revalidatePath("/dashboard/events");
    redirect(`/dashboard/events?error=${encodeURIComponent(listingErrorMessage(error.message) ?? error.message)}`);
  }

  if (next === "available" && updated) {
    await notify({
      eventKey: "listing.published",
      recipientProfileId: userId,
      link: `/dashboard/events/${id}`,
      variables: { event_name: updated.name },
    });
  }

  revalidatePath("/dashboard/events");
}
