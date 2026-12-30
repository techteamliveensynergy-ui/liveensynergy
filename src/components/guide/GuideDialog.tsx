"use client";

import { useEffect, useRef, useState } from "react";
import { WELCOME_CARDS } from "@/lib/brand-guide";

/**
 * The welcome cards, one at a time. Native <dialog>, so focus stays inside and
 * Esc closes it. Mounted only while open, so each opening starts at card 1.
 */
export function GuideDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const card = WELCOME_CARDS[step];
  const last = step === WELCOME_CARDS.length - 1;

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="guide-title"
      data-testid="brand-guide"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-[var(--color-ink)] shadow-xl backdrop:bg-black/60"
    >
      <div className="p-6">
        <div className="flex items-center justify-between gap-3 text-xs text-[var(--color-ink-soft)]">
          <span aria-live="polite">
            {step + 1} of {WELCOME_CARDS.length}
          </span>
          <button type="button" className="font-semibold underline" onClick={() => ref.current?.close()}>
            Skip
          </button>
        </div>
        {/* A fixed floor keeps the buttons still as the text length changes. */}
        <div className="min-h-[15rem] pt-4 text-center">
          <div className="text-5xl" aria-hidden>
            {card.icon}
          </div>
          <h2 id="guide-title" className="mt-3 font-display text-xl font-semibold">
            {card.title}
          </h2>
          <p className="mt-1 font-semibold">{card.lead}</p>
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{card.body}</p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn btn-ghost text-sm disabled:invisible"
            onClick={() => setStep(step - 1)}
            disabled={step === 0}
          >
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary text-sm"
            onClick={() => (last ? ref.current?.close() : setStep(step + 1))}
          >
            {last ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
