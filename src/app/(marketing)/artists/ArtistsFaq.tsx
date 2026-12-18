"use client";

import { useId, useState } from "react";

export type ArtistsFaqItem = { q: string; a: string };

/**
 * One-open-at-a-time accordion for the Artists & Organisers FAQ. Same classes
 * as the design's FAQ rows; the clickable header is a real button so it works
 * from the keyboard and announces its open state.
 */
export function ArtistsFaq({ faqs }: { faqs: ArtistsFaqItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();

  return (
    <div className="flex flex-col border-t border-[#2e4028]">
      {faqs.map((faq, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-panel-${i}`;
        const buttonId = `${baseId}-button-${i}`;
        return (
          <div key={faq.q} className="group cursor-pointer border-b border-[#2e4028]">
            <h3 className="font-[inherit]">
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full cursor-pointer items-start justify-between gap-8 px-1 py-7 text-left lg:py-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#d4f040]"
              >
                <span className="flex items-start gap-6">
                  <span aria-hidden className="ao-poster mt-0.5 w-8 shrink-0 text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black text-[#2e4028]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="ao-poster text-[length:calc((min(clamp(20px,2.5vw,28px),var(--les-knee,9999px))_+_max(clamp(20px,2.5vw,28px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight text-[#f2efe4] transition-colors group-hover:text-[#d4f040]">
                    {faq.q}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="ao-poster mt-0.5 shrink-0 text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#d4f040] transition-transform duration-300"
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
              className="px-14 pb-7"
              onClick={() => setOpen(null)}
            >
              <p className="max-w-3xl whitespace-pre-line text-[length:calc((min(17px,var(--les-knee,9999px))_+_max(17px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">
                {faq.a}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
