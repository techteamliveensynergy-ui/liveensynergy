"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { sendUserPasswordReset, suspendUser, type AdminAccessState } from "../../actions";

function Submit({ label, pending, className }: { label: string; pending: string; className: string }) {
  const { pending: isPending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={isPending}>
      {isPending ? pending : label}
    </button>
  );
}

function Feedback({ state }: { state: AdminAccessState }) {
  if (state.error) return <p className="mt-2 text-sm text-[var(--color-accent)]">{state.error}</p>;
  if (state.message) return <p className="mt-2 text-sm text-[var(--color-olive-deep)]">{state.message}</p>;
  return null;
}

/** Suspend until a date (lifts itself) — admin user page, Platform access. */
export function SuspendUserForm({ userId, minDate }: { userId: string; minDate: string }) {
  const [state, action] = useActionState<AdminAccessState, FormData>(suspendUser, {});
  return (
    <form action={action} className="mt-4 border-t border-black/5 pt-4">
      <input type="hidden" name="user_id" value={userId} />
      <p className="text-sm font-semibold text-[var(--color-ink)]">Suspend until a date</p>
      <p className="text-xs text-[var(--color-ink-soft)]">
        Like blocking, but access comes back by itself at the start of the chosen day (UK time). They&apos;re emailed
        the date.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div>
          <label className="field-label" htmlFor="suspend_until">
            Suspended until
          </label>
          <input id="suspend_until" name="until" type="date" min={minDate} required className="input w-auto" />
        </div>
        <div className="min-w-[14rem] flex-1">
          <label className="field-label" htmlFor="suspend_reason">
            Reason (shown to them)
          </label>
          <input id="suspend_reason" name="reason" className="input" placeholder="e.g. Repeated invalid survey responses" />
        </div>
        <Submit label="Suspend" pending="Suspending…" className="btn btn-ghost text-[var(--color-accent)]" />
      </div>
      <Feedback state={state} />
    </form>
  );
}

/** "Send password reset link" — our email via the outbox / Resend (0135). */
export function SendResetLinkForm({ userId, email, disabledReason }: { userId: string; email: string | null; disabledReason?: string }) {
  const [state, action] = useActionState<AdminAccessState, FormData>(sendUserPasswordReset, {});
  return (
    <form action={action}>
      <input type="hidden" name="user_id" value={userId} />
      <p className="text-sm text-[var(--color-ink-soft)]">
        Emails {email ? <span className="font-medium text-[var(--color-ink)]">{email}</span> : "the user"} a one-time
        link (valid for an hour) to choose a new password. Their current password keeps working until they use it.
      </p>
      {disabledReason ? (
        <p className="mt-3 text-sm text-[var(--color-ink-soft)]">{disabledReason}</p>
      ) : (
        <div className="mt-3">
          <Submit label="Send password reset link" pending="Sending…" className="btn btn-ghost" />
        </div>
      )}
      <Feedback state={state} />
    </form>
  );
}
