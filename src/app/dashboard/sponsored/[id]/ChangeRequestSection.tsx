"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { SponsoredEventCancellationRequest, SponsoredEventChangeRequest } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { requestEventChange, type SponsoredState } from "../actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-ghost text-sm" disabled={pending}>
      {pending ? "Sending…" : "Request change"}
    </button>
  );
}

/**
 * The one way a party asks the team for anything to be different, including an
 * event that can't go ahead (client, 29 Dec 2026). Nothing changes until the
 * team acts: cancelling stays theirs alone (0114).
 */
export function ChangeRequestSection({
  eventId,
  requests,
  earlierCancellations,
  open,
}: {
  eventId: string;
  requests: SponsoredEventChangeRequest[];
  /** Asks sent through the old separate cancel form, so their status stays visible. */
  earlierCancellations: SponsoredEventCancellationRequest[];
  /** False once the partnership is over: history only, no new request. */
  open: boolean;
}) {
  const [state, formAction] = useActionState<SponsoredState, FormData>(requestEventChange, {});

  const history = [
    ...requests.map((r) => ({
      id: r.id,
      text: r.summary,
      status: r.status as string,
      reply: r.admin_response,
      at: r.created_at,
    })),
    ...earlierCancellations.map((r) => ({
      id: r.id,
      text: r.reason,
      status: r.status as string,
      reply: r.admin_note,
      at: r.created_at,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div id="change-requests" className="card scroll-mt-6 p-6">
      {/* Older notifications link to #cancellation. */}
      <span id="cancellation" className="block scroll-mt-6" />
      <h2 className="text-lg font-semibold">Request a change</h2>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        Tell the team what needs to change on this partnership, or if the event can&apos;t go ahead. Nothing changes
        until they review it, and we&apos;ll notify you of the outcome.
      </p>

      {state.error && (
        <p role="alert" className="mt-3 rounded-lg bg-[var(--color-pink)] px-3 py-2 text-sm text-[var(--color-accent)]">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="mt-3 rounded-lg bg-[var(--color-sage)] px-3 py-2 text-sm text-[var(--color-olive-deep)]">
          {state.message}
        </p>
      )}

      {open && (
        <form action={formAction} className="mt-3 flex flex-wrap items-end gap-2">
          <input type="hidden" name="event_id" value={eventId} />
          <label className="min-w-[16rem] flex-1 text-sm">
            <span className="field-label">What would you like to change?</span>
            <textarea name="summary" className="textarea mt-1" required minLength={10} maxLength={2000} />
          </label>
          <Submit />
        </form>
      )}

      {history.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-black/10 pt-4">
          {history.map((r) => (
            <div key={r.id} className="rounded-lg border border-black/10 px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span>{r.text}</span>
                <span className="rounded-full bg-[var(--color-mist)] px-2 py-0.5 text-[11px] font-semibold capitalize text-[var(--color-ink-soft)]">
                  {r.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                Sent {formatDateTime(r.at)}
                {r.reply ? ` · Team: ${r.reply}` : ""}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
