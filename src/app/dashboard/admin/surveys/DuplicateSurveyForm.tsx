"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ErrorBanner } from "@/components/onboarding/parts";
import { duplicateSurveyTemplate, type SurveyState } from "./actions";

function DuplicateButton({ className }: { className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? "Duplicating…" : "Duplicate"}
    </button>
  );
}

/** Starts a new draft from this survey's questions, then opens it. */
export function DuplicateSurveyForm({ id, className = "btn btn-ghost text-sm" }: { id: string; className?: string }) {
  const [state, formAction] = useActionState<SurveyState, FormData>(duplicateSurveyTemplate, {});
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="source_id" value={id} />
      <DuplicateButton className={className} />
      <ErrorBanner error={state.error} />
    </form>
  );
}
