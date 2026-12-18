"use client";

import { useState, type CSSProperties } from "react";

const NUMBER_COLOURS = ["var(--color-les-lime)", "var(--color-les-teal)", "var(--color-les-coral)"];

/**
 * "More than just a survey" tiles: a glow follows the pointer, and clicking
 * a tile pins it (the others dim) until it's clicked again.
 */
export function CampaignElements({ items }: { items: { number: string; title: string; text: string }[] }) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <div className="pk-benefit-grid mt-14 lg:mt-8 grid gap-px overflow-hidden rounded-xl border bg-[var(--color-les-line)] md:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <button
          type="button"
          key={item.number}
          data-pk-reveal
          aria-pressed={active === item.number}
          onClick={() => setActive(active === item.number ? null : item.number)}
          onPointerMove={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty("--pk-pointer-x", `${event.clientX - bounds.left}px`);
            event.currentTarget.style.setProperty("--pk-pointer-y", `${event.clientY - bounds.top}px`);
          }}
          style={{ "--pk-reveal-delay": `${(index % 3) * 80}ms` } as CSSProperties}
          className="pk-benefit relative min-h-80 overflow-hidden bg-[var(--color-les-panel)] p-7 text-left lg:min-h-0 lg:px-8 lg:py-7"
        >
          <span className="pk-benefit-glow" aria-hidden="true" />
          <span className="pk-benefit-edge" aria-hidden="true" />
          <span className="pk-benefit-body relative z-10 block">
            <span className="pk-display block text-5xl" style={{ color: NUMBER_COLOURS[index % 3] }}>
              {item.number}
            </span>
            <span className="pk-display mt-8 block text-3xl lg:mt-4 leading-[1.05] text-[var(--color-les-cream)]">{item.title}</span>
            <span className="mt-4 lg:mt-3 block text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-6 text-[#7a8c7a]">{item.text}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
