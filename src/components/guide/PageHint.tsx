"use client";

import { useState } from "react";
import { dismissHint } from "@/app/dashboard/guide-actions";
import { PAGE_HINTS, type HintKey } from "@/lib/brand-guide";

/** A page's short "what's here" note, until the brand presses Got it. */
export function PageHint({ hint, seen }: { hint: HintKey; seen: string[] }) {
  const [hidden, setHidden] = useState(false);
  if (hidden || seen.includes(hint)) return null;
  const { title, points } = PAGE_HINTS[hint];
  return (
    <aside className="card mb-5 px-4 py-3 text-xs" data-testid={`page-hint-${hint}`} aria-label={title}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="font-semibold text-[var(--color-ink)]">💡 {title}</p>
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            setHidden(true);
            void dismissHint(hint);
          }}
        >
          Got it
        </button>
      </div>
      <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[var(--color-ink-soft)]">
        {points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </aside>
  );
}
