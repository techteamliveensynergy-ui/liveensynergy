"use client";

import { useActionState, useState } from "react";
import { declineProposal, type DeclineProposalState } from "../actions";

/**
 * "Not for us" on a proposed event (Testing notes 6 Dec): the brand declines
 * it with a reason, so the team can suggest something better. Only while the
 * proposal is still being agreed; a confirmed partnership is cancelled through
 * the team instead.
 */
export function DeclineProposal({ eventId, eventName }: { eventId: string; eventName: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeclineProposalState, FormData>(declineProposal, {});

  if (!open) {
    return (
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
        Decline this event
      </button>
    );
  }
  return (
    <form action={action} className="w-full rounded-xl border border-black/10 bg-[var(--color-mist)] p-4" data-testid="decline-proposal">
      <input type="hidden" name="event_id" value={eventId} />
      <p className="text-sm font-semibold">Decline {eventName}?</p>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        The proposal is withdrawn and our team will suggest another event for your campaign. Tell us why, so the next
        suggestion fits better.
      </p>
      <textarea
        name="reason"
        required
        rows={3}
        maxLength={1000}
        className="textarea mt-3"
        placeholder="e.g. the audience doesn't match our target, or the date is too late"
      />
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-[var(--color-accent)]">
          {state.error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" className="btn btn-dark" disabled={pending}>
          {pending ? "Declining…" : "Yes, decline this event"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={pending}>
          Keep it
        </button>
      </div>
    </form>
  );
}
