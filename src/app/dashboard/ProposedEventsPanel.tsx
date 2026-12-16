import Link from "next/link";
import { toggleAgreement } from "@/app/dashboard/sponsored/actions";
import { DeclineProposal } from "@/app/dashboard/sponsored/[id]/DeclineProposal";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { campaignTitle } from "@/lib/campaign-requests";
import { formatEventDateTime } from "@/lib/event-time";
import type { Campaign, SponsoredEvent } from "@/lib/types";

/**
 * The events the team has proposed for the brand's campaigns, grouped by
 * campaign, with Accept and Decline right on the dashboard (client, 16 Dec).
 *
 *  - Accept one → the brand's agreement; the campaign's other proposals are put
 *    on hold quietly (0144) and come back if this one falls through. The artist
 *    still has to confirm.
 *  - Decline any number of them, even all — the team is told and suggests more.
 *  - A proposal on hold isn't listed; one line says they're being kept.
 *
 * Every campaign and event name opens in a new tab so the brand keeps its place.
 */
export function ProposedEventsPanel({
  campaigns,
  sponsored,
  artistNames,
}: {
  campaigns: Campaign[];
  sponsored: SponsoredEvent[];
  artistNames: Map<string, string>;
}) {
  const live = sponsored.filter((e) => e.status === "in_progress" && !e.cancelled_at && e.campaign_id);
  const groups = new Map<string, SponsoredEvent[]>();
  for (const e of live) {
    groups.set(e.campaign_id as string, [...(groups.get(e.campaign_id as string) ?? []), e]);
  }
  // Only groups with something for the brand to do or to wait on.
  const shown = [...groups.entries()].filter(([, evs]) => evs.some((e) => !e.brand_held_at));
  if (shown.length === 0) return null;

  return (
    <div className="card mt-6 p-6" id="proposed-events" data-testid="brand-proposed-events">
      <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Proposed events</h2>
      <p className="text-sm text-[var(--color-ink-soft)]">
        Our team has matched your campaigns with these events. Accept the one you want — the others for that campaign
        are kept on hold in case it falls through — or decline any you don&apos;t want.
      </p>

      <div className="mt-4 space-y-5">
        {shown.map(([campaignId, evs]) => {
          const campaign = campaigns.find((c) => c.id === campaignId);
          const accepted = evs.find((e) => e.brand_agreed);
          const toDecide = evs.filter((e) => !e.brand_agreed && !e.brand_held_at);
          const heldCount = evs.filter((e) => e.brand_held_at).length;
          return (
            <section key={campaignId} className="rounded-2xl border border-black/10 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={`/dashboard/campaigns/live/${campaignId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--color-ink)] underline decoration-black/20 underline-offset-2 hover:decoration-current"
                >
                  {campaign ? campaignTitle(campaign, `Campaign ${campaign.reference}`) : "Your campaign"}
                </Link>
                {campaign && <span className="text-xs text-[var(--color-ink-soft)]">Ref {campaign.reference}</span>}
              </div>

              {accepted && (
                <div className="mt-3 rounded-xl bg-[var(--color-mist)] p-3">
                  <p className="text-sm">
                    <span className="font-semibold">You accepted </span>
                    <EventLink event={accepted} />
                    <span className="text-[var(--color-ink-soft)]"> — waiting for the artist to confirm.</span>
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-ink-soft)]">{eventFacts(accepted, artistNames)}</p>
                  {heldCount > 0 && (
                    <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                      {heldCount} other proposed event{heldCount === 1 ? " is" : "s are"} kept on hold in case this
                      one falls through.
                    </p>
                  )}
                  <form action={toggleAgreement} className="mt-2">
                    <input type="hidden" name="id" value={accepted.id} />
                    <button type="submit" className="btn btn-ghost text-sm">
                      Withdraw my acceptance
                    </button>
                  </form>
                </div>
              )}

              {!accepted && (
                <ul className="mt-3 divide-y divide-black/5">
                  {toDecide.map((e) => (
                    <li key={e.id} className="py-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">
                            <EventLink event={e} />
                          </p>
                          <p className="text-xs text-[var(--color-ink-soft)]">{eventFacts(e, artistNames)}</p>
                        </div>
                        <form action={toggleAgreement} className="shrink-0">
                          <input type="hidden" name="id" value={e.id} />
                          <ConfirmSubmit
                            label="Accept"
                            pendingLabel="Accepting…"
                            title="Accept this event?"
                            body={
                              <>
                                You&apos;re choosing <strong>{e.name}</strong> for this campaign.
                                {toDecide.length > 1 &&
                                  " The other proposed events for it are kept on hold — they come back if this one falls through."}{" "}
                                The artist still has to confirm. You can withdraw your acceptance until they do.
                              </>
                            }
                            confirmLabel="Yes, accept this event"
                            className="btn btn-primary text-sm"
                          />
                        </form>
                      </div>
                      <div className="mt-2">
                        <DeclineProposal eventId={e.id} eventName={e.name} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function EventLink({ event }: { event: SponsoredEvent }) {
  return (
    <Link
      href={`/dashboard/sponsored/${event.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="underline decoration-black/20 underline-offset-2 hover:decoration-current"
    >
      {event.name}
    </Link>
  );
}

function eventFacts(e: SponsoredEvent, artistNames: Map<string, string>): string {
  const when = formatEventDateTime({ date: e.event_date, time: e.start_time, timeZone: e.timezone });
  const artist = e.artist_profile_id ? artistNames.get(e.artist_profile_id) : null;
  return [artist ? `by ${artist}` : null, when || "date TBC", e.location || null].filter(Boolean).join(" · ");
}
