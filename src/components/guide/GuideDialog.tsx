"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { WELCOME_CARDS } from "@/lib/brand-guide";
import { setNavDrawer } from "@/lib/nav-drawer";

const GAP = 14;
const EDGE = 12;

interface Place {
  card: { left: number; top: number };
  /** The menu item, or null if it isn't on the page (the card is centred). */
  ring: { left: number; top: number; width: number; height: number } | null;
  arrow: { left: number; top: number } | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));

/** Beside the menu item where there's room (desktop), otherwise under or over it (phones). */
function placeFor(item: DOMRect | null, w: number, h: number): Place {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!item || !item.width) return { card: { left: (vw - w) / 2, top: (vh - h) / 2 }, ring: null, arrow: null };
  const ring = { left: item.left, top: item.top, width: item.width, height: item.height };
  const midY = item.top + item.height / 2;
  if (item.right + GAP + w + EDGE <= vw) {
    const left = item.right + GAP;
    return { ring, card: { left, top: clamp(midY - h / 2, EDGE, vh - h - EDGE) }, arrow: { left: left - 5, top: midY - 5 } };
  }
  const left = clamp(item.left, EDGE, vw - w - EDGE);
  const below = item.bottom + GAP + h + EDGE <= vh;
  const top = below ? item.bottom + GAP : Math.max(EDGE, item.top - GAP - h);
  return { ring, card: { left, top }, arrow: { left: left + 24, top: below ? top - 5 : top + h - 5 } };
}

/**
 * The welcome cards: a small card that moves down the menu, beside the item it
 * describes (client, 30 Dec 2026). Native <dialog>, so focus stays inside and
 * Esc closes it. Mounted only while open, so each opening starts at card 1. On
 * a phone the menu drawer is opened for the tour and closed after it.
 */
export function GuideDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [place, setPlace] = useState<Place | null>(null);
  const card = WELCOME_CARDS[step];
  const last = step === WELCOME_CARDS.length - 1;

  const measure = useCallback(() => {
    const box = cardRef.current;
    if (!box) return;
    const item = document.querySelector<HTMLElement>(`[data-nav-href="${card.href}"]`);
    item?.scrollIntoView({ block: "nearest" });
    setPlace(placeFor(item?.getBoundingClientRect() ?? null, box.offsetWidth, box.offsetHeight));
  }, [card.href]);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    setNavDrawer(true);
    return () => setNavDrawer(false);
  }, []);

  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    // The phone drawer slides in: follow it to where it stops.
    document.addEventListener("transitionend", measure);
    return () => {
      window.removeEventListener("resize", measure);
      document.removeEventListener("transitionend", measure);
    };
  }, [measure]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="guide-title"
      data-testid="brand-guide"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      {place?.ring ? (
        // The shadow dims everything except the menu item.
        <div
          aria-hidden
          data-testid="guide-highlight"
          className="pointer-events-none fixed rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] ring-2 ring-[var(--color-les-lime)]"
          style={place.ring}
        />
      ) : (
        <div aria-hidden className="pointer-events-none fixed inset-0 bg-black/55" />
      )}
      {place?.arrow && (
        <div aria-hidden className="fixed h-2.5 w-2.5 rotate-45 bg-[var(--color-les-cream)]" style={place.arrow} />
      )}
      <div
        ref={cardRef}
        data-testid="guide-card"
        className="fixed w-64 rounded-xl bg-[var(--color-les-cream)] p-3.5 text-[var(--color-les-ink)] shadow-xl"
        style={place ? place.card : { visibility: "hidden" }}
      >
        <h2 id="guide-title" className="text-sm font-semibold">
          {card.title}
        </h2>
        <div aria-live="polite">
          <p className="mt-0.5 text-xs font-medium">{card.lead}</p>
          <p className="mt-1 text-xs leading-snug opacity-75">{card.body}</p>
        </div>
        <div className="mt-3 flex items-center gap-3 text-xs">
          <span className="tabular-nums opacity-60">
            {step + 1} of {WELCOME_CARDS.length}
          </span>
          {!last && (
            <button type="button" className="underline opacity-75 hover:opacity-100" onClick={() => ref.current?.close()}>
              Skip
            </button>
          )}
          <span className="flex-1" />
          {step > 0 && (
            <button type="button" className="font-semibold" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          <button
            type="button"
            autoFocus
            className="rounded-full bg-[var(--color-les-ink)] px-3 py-1.5 font-semibold text-[var(--color-les-cream)]"
            onClick={() => (last ? ref.current?.close() : setStep(step + 1))}
          >
            {last ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
