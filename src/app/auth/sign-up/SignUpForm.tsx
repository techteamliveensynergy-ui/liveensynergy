"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Field } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { SIGNUP_ROLE_OPTIONS, ROLE_LABELS, type Role } from "@/lib/constants";
import { termsForRole, termsHref } from "@/lib/terms";
import { MIN_PASSWORD_LENGTH, PASSWORD_HINT } from "@/lib/password";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import { signUp, type AuthState } from "../actions";

function isRole(value: string | undefined): value is Role {
  return !!value && SIGNUP_ROLE_OPTIONS.some((o) => o.value === value);
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary w-full" disabled={pending}>
      {pending ? "Creating account…" : "Create account"}
    </button>
  );
}

export function SignUpForm({
  initialRole,
  event,
  returnTo,
  googleEnabled = false,
}: {
  /** A survey page to come back to after signing up (Testing notes 7 Nov). */
  returnTo?: string;
  initialRole?: string;
  /** A sponsored_events reference from a public survey's CTA — see signUp()'s
   *  pending_event_reference for where this ends up. */
  event?: string;
  /** "Continue with Google" is configured (GOOGLE_SIGNIN_ENABLED). */
  googleEnabled?: boolean;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(signUp, {});
  const preset = isRole(initialRole) ? initialRole : "";
  const [role, setRole] = useState<Role | "">(preset);
  const [step, setStep] = useState<1 | 2>(preset ? 2 : 1);
  const terms = termsForRole(role);

  if (state.message) {
    return (
      <p className="rounded-lg bg-[var(--color-sage)] px-4 py-3 text-sm text-[var(--color-olive-deep)]">
        {state.message}
      </p>
    );
  }

  // Step 1 — choose your role. This is the first thing every new user does.
  if (step === 1) {
    return (
      <div className="space-y-5">
        <div>
          <p className="field-label">
            First, tell us who you are
            <span className="text-[var(--color-accent)]"> *</span>
          </p>
          <div className="grid gap-2">
            {SIGNUP_ROLE_OPTIONS.map((opt) => {
              const active = role === opt.value;
              return (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => setRole(opt.value)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-[var(--color-brand)] bg-[var(--color-gold)]/40 ring-2 ring-[var(--color-brand)]/30"
                      : "border-black/10 hover:border-[var(--color-brand)]/50"
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {opt.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--color-ink-soft)]">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary w-full"
          disabled={!role}
          onClick={() => setStep(2)}
        >
          Continue
        </button>
      </div>
    );
  }

  // Step 2 — account details.
  //
  // "Sign up with Google" is its OWN <form> (it posts to the Google action), so
  // it must sit OUTSIDE the sign-up <form>: a form nested in a form is invalid
  // HTML, the browser drops the inner tag, and the Google button silently
  // became a submit button of the sign-up form — which then failed validation
  // (empty name/email/password) or ran sign-up instead. QA 5 Nov: "Opening
  // Google…" and nothing happened, on sign-up only (sign-in has no outer form).
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-lg bg-[var(--color-mist)] px-3 py-2 text-sm">
        <span>
          Joining as{" "}
          <span className="font-semibold text-[var(--color-brand-dark)]">
            {role && ROLE_LABELS[role]}
          </span>
        </span>
        <button
          type="button"
          className="font-semibold text-[var(--color-brand)] hover:underline"
          onClick={() => setStep(1)}
        >
          Change
        </button>
      </div>

      {googleEnabled && (
        <>
          {/* The role card picked in step 1 travels with the Google round trip;
              Terms are accepted on the next screen (/auth/complete). */}
          <GoogleButton role={role} next={returnTo} label="Sign up with Google" />
          <OrDivider />
        </>
      )}

    <form action={formAction} className="space-y-5">
      <input type="hidden" name="role" value={role} />
      {event && <input type="hidden" name="event" value={event} />}
      {returnTo && <input type="hidden" name="redirectTo" value={returnTo} />}

      {state.error && (
        <p className="rounded-lg bg-[var(--color-pink)] px-3 py-2 text-sm text-[var(--color-accent)]">
          {state.error}
        </p>
      )}

      <Field label="Full name" htmlFor="fullName" required>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          className="input"
          placeholder="Sakshi Gulati"
          required
        />
      </Field>

      <Field label="Email" htmlFor="email" required>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          className="input"
          placeholder="you@example.com"
          required
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        required
        hint={PASSWORD_HINT}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
      </Field>

      {/* Each party agrees to different things, so the summary is specific to
          the role they picked in step 1 (3 Aug standup). */}
      {terms && (
        <div className="rounded-xl border border-black/10 bg-[var(--color-mist)] p-4">
          {terms.key === "audience" && (
            <>
              <p className="text-sm font-semibold text-[var(--color-ink)]">
                Important Things to Know Before You Participate
              </p>
              <ul className="mb-4 mt-2 list-disc space-y-1.5 pl-5 text-xs text-[var(--color-ink-soft)]">
                {terms.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </>
          )}
          <label className="flex items-start gap-2.5 text-sm text-[var(--color-ink)]">
            <input
              type="checkbox"
              name="terms_accepted"
              required
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>
              {/* Audience Terms 3.1–3.2: 18+, confirmed at registration (no date of birth — GDPR). */}
              {terms.key === "audience" && <>I confirm I&apos;m 18 or over, and </>}
              I&apos;ve read and agree to the{" "}
              <Link
                href={termsHref(terms)}
                target="_blank"
                className="font-semibold text-[var(--color-brand-dark)] underline"
              >
                {terms.title}
              </Link>{" "}
              and the{" "}
              <Link
                href="/privacy"
                target="_blank"
                className="font-semibold text-[var(--color-brand-dark)] underline"
              >
                Privacy Policy
              </Link>
              .<span className="text-[var(--color-accent)]"> *</span>
            </span>
          </label>
        </div>
      )}

      <SubmitButton />
    </form>
    </div>
  );
}
