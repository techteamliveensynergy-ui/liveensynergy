"use client";

import { useId, useState } from "react";

export type ArtistsFaqItem = { q: string; a: string };

/** One-open-at-a-time accordion for the Artists & Organisers FAQ. */
export function ArtistsFaq({ faqs }: { faqs: ArtistsFaqItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();

  return (
    <div className="flex flex-col border-t border-[var(--color-les-line)]">
      {faqs.map((faq, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-panel-${i}`;
        const buttonId = `${baseId}-button-${i}`;
        return (
          <div key={faq.q} className="group border-b border-[var(--color-les-line)]">
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full cursor-pointer items-start justify-between gap-4 px-1 py-7 text-left md:gap-8"
              >
                <span className="flex items-start gap-4 md:gap-6">
                  <span
                    aria-hidden
                    className="ao-poster mt-0.5 w-8 shrink-0 text-[20px] font-black text-[var(--color-les-line)]"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="ao-poster text-[clamp(20px,2.5vw,28px)] font-black leading-tight text-[var(--color-les-cream)] transition-colors group-hover:text-[var(--color-les-lime)]">
                    {faq.q}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="ao-poster mt-0.5 shrink-0 text-[28px] font-black leading-none text-[var(--color-les-lime)] transition-transform duration-300 motion-reduce:transition-none"
                  style={{ transform: isOpen ? "rotate(45deg)" : "none" }}
                >
                  +
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="pb-7 pl-12 pr-1 md:px-14"
            >
              <p className="max-w-3xl whitespace-pre-line text-[17px] leading-[1.6] text-[var(--color-les-muted)]">
                {faq.a}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
