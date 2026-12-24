"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { SOCIAL_PLATFORMS, type SocialLinks } from "@/lib/social-links";
import { displayUrl } from "@/lib/urls";
import { saveSocialLinks, type SocialState } from "./actions";

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save links"}
    </button>
  );
}

export function SocialLinksForm({ links }: { links: SocialLinks }) {
  const [state, action] = useActionState<SocialState, FormData>(saveSocialLinks, {});
  return (
    <form action={action} className="card max-w-xl space-y-4 p-5">
      {state.error && (
        <p role="alert" className="rounded-lg bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-lg bg-[var(--color-sage)] px-4 py-3 text-sm">
          ✓ Saved. The website footer shows these now.
        </p>
      )}
      {SOCIAL_PLATFORMS.map((p) => (
        <div key={p.key}>
          <label className="field-label" htmlFor={`social-${p.key}`}>
            {p.label}
          </label>
          <input
            id={`social-${p.key}`}
            name={p.key}
            className="input"
            placeholder={p.example}
            defaultValue={state.values?.[p.key] ?? displayUrl(links[p.key])}
          />
        </div>
      ))}
      <Save />
    </form>
  );
}
