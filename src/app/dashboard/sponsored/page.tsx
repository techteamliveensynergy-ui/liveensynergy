import { PageHint } from "@/components/guide/PageHint";
import { guideState } from "@/lib/brand-guide";
import { sponsorshipStatus } from "@/lib/event-safety";
import { campaignTitle } from "@/lib/campaign-requests";
import Link from "next/link";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState, StatusBadge } from "@/components/dashboard/ui";
import type { SponsoredEvent } from "@/lib/types";
import { formatEventDateTime } from "@/lib/event-time";

export const metadata = { title: "Partnered events" };

export default async function SponsoredPage() {
  const { profile, user } = await requireRole(["brand", "artist", "event"]);
  const supabase = await createClient();

  const isBrand = profile.role === "brand";

  const { data: brand } = isBrand
    ? await supabase
        .from("brands")
        .select("id")
        .eq("profile_id", profile.id)
        .maybeSingle<{ id: string }>()
    : { data: null };

  // Scoped by owner, not left to RLS.
  //
  // This used to select every row and rely on the policy to filter, with a
  // comment claiming RLS "returns only the sponsored events this user is a
  // party to". It doesn't: `sponsored_events: public read confirmed` (0002)
  // deliberately exposes every `confirmed` and `completed` row to any
  // signed-in user so the *audience* can discover events. On this page that
  // meant a brand's own list included rival brands' confirmed deals, budgets
  // and remaining reward pools. Found 11 Aug 2026 — see L7 in lessons.md.
  const query = supabase.from("sponsored_events").select("*");
  const { data } = await (isBrand
    ? // A brand with no `brands` row yet owns nothing; match nothing rather
      // than dropping the filter and showing everything.
      query.eq("brand_id", brand?.id ?? "00000000-0000-0000-0000-000000000000")
    : query.eq("artist_profile_id", profile.id)
  ).order("created_at", { ascending: false });
  const events = (data ?? []) as SponsoredEvent[];

  // Which campaign each proposal is for (Testing notes 6 Dec: a brand with two
  // live campaigns couldn't tell). The brand reads its own campaigns.
  const campaignIds = [...new Set(events.map((e) => e.campaign_id).filter((x): x is string => !!x))];
  const { data: campaignRows } =
    isBrand && campaignIds.length
      ? await supabase
          .from("campaigns")
          .select("id, reference, campaign_name, target_name, category, category_other")
          .in("id", campaignIds)
      : { data: [] };
  const campaignLabel = new Map(
    ((campaignRows ?? []) as {
      id: string;
      reference: string;
      campaign_name: string | null;
      target_name: string | null;
      category: string | null;
      category_other: string | null;
    }[]).map((c) => [c.id, `${campaignTitle(c, `Campaign ${c.reference}`)} (${c.reference})`]),
  );

  // Split by status rather than showing one undifferentiated list — a live deal
  // and one still being negotiated need completely different attention, and
  // confirmed is the set people come to this tab looking for.
  const confirmed = events.filter((e) => e.status === "confirmed");
  const inProgress = events.filter((e) => e.status === "in_progress");
  const completed = events.filter((e) => e.status === "completed");

  return (
    <div>
      <PageHeader
        title="Partnered events"
        subtitle="Confirmed and in-progress partnerships linking a brand and an artist or event."
        action={
          isBrand ? (
            <Link href="/dashboard/campaigns/new" className="btn btn-primary">
              + Request a campaign
            </Link>
          ) : undefined
        }
      />
      {isBrand && <PageHint hint="events" seen={guideState(user).hints ?? []} />}

      {events.length === 0 ? (
        <EmptyState
          icon="🤝"
          title="No partnered events yet"
          body={
            isBrand
              ? "Request a campaign and the Live En Synergy team matches it with artists. Proposed events appear here for you to agree."
              : "When the Live En Synergy team proposes your event for a brand's campaign, it appears here to review and agree."
          }
          cta={
            isBrand
              ? { href: "/dashboard/campaigns/new", label: "Request a campaign" }
              : undefined
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Always rendered, even when empty — this is the section people are
              looking for, and its absence would read as a missing feature. */}
          <Section
            title="Confirmed partnerships"
            description="Both sides have agreed terms. These are live — audience sign-ups and reward releases run against them."
            count={confirmed.length}
            emptyNote={
              isBrand
                ? "Nothing confirmed yet — once you and the artist both agree terms, the deal moves here."
                : "Nothing confirmed yet — once you and the brand both agree terms, the deal moves here."
            }
            events={confirmed}
            campaignLabel={campaignLabel}
          />

          {inProgress.length > 0 && (
            <Section
              title="Awaiting agreement"
              description="Terms are still open and editable until both parties have agreed."
              count={inProgress.length}
              events={inProgress}
              campaignLabel={campaignLabel}
            />
          )}

          {completed.length > 0 && (
            <Section
              title="Completed"
              description="Wrapped up and kept for your records."
              count={completed.length}
              events={completed}
              campaignLabel={campaignLabel}
            />
          )}
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  description,
  count,
  events,
  emptyNote,
  campaignLabel,
}: {
  title: string;
  description: string;
  count: number;
  events: SponsoredEvent[];
  campaignLabel: Map<string, string>;
  /** Shown instead of the list when the section is empty. */
  emptyNote?: string;
}) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
          {title}{" "}
          <span className="text-sm font-normal text-[var(--color-ink-soft)]">
            ({count})
          </span>
        </h2>
        <p className="text-xs text-[var(--color-ink-soft)]">{description}</p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl bg-[var(--color-mist)] p-6 text-center text-sm text-[var(--color-ink-soft)]">
          {emptyNote}
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((e) => (
            <SponsoredCard key={e.id} event={e} campaign={e.campaign_id ? campaignLabel.get(e.campaign_id) : undefined} />
          ))}
        </div>
      )}
    </section>
  );
}

function SponsoredCard({ event: e, campaign }: { event: SponsoredEvent; campaign?: string }) {
  return (
    <Link
      href={`/dashboard/sponsored/${e.id}`}
      className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:-translate-y-0.5"
    >
      <div>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">{e.name}</h3>
          <StatusBadge status={sponsorshipStatus(e)} />
        </div>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          {[
            formatEventDateTime({ date: e.event_date, time: e.start_time, timeZone: e.timezone }),
            e.location,
          ]
            .filter(Boolean)
            .join(" · ") || "No date set"}
        </p>
        {campaign && (
          <p className="mt-1 text-sm">
            <span className="text-[var(--color-ink-soft)]">For campaign:</span> <span className="font-semibold">{campaign}</span>
          </p>
        )}
        <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
          Partnership ref {e.reference}
          {e.artist_display_name ? ` · with ${e.artist_display_name}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2 text-xs">
        <span
          className={`rounded-full px-2 py-0.5 ${e.brand_agreed ? "bg-[var(--color-sage)] text-[var(--color-olive-deep)]" : "bg-[var(--color-mint)] text-[var(--color-ink-soft)]"}`}
        >
          {e.brand_agreed ? "Brand agreed ✓" : "Brand: waiting"}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 ${e.artist_agreed ? "bg-[var(--color-sage)] text-[var(--color-olive-deep)]" : "bg-[var(--color-mint)] text-[var(--color-ink-soft)]"}`}
        >
          {e.artist_agreed ? "Artist agreed ✓" : "Artist: waiting"}
        </span>
      </div>
    </Link>
  );
}
