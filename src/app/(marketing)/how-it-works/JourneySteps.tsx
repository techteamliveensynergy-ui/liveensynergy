"use client";

import { useState } from "react";
import { steps } from "./content";

const pad = (n: number) => String(n).padStart(2, "0");
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

/** The six-step journey: a progress meter on the left, an accordion of steps on the right. */
export function JourneySteps({ intro }: { intro: React.ReactNode }) {
  const [step, setStep] = useState<number | null>(null);
  const current = step === null ? 0 : step + 1;

  return (
    <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-22 md:grid-cols-[.85fr_1.15fr] md:gap-16 md:py-16 lg:px-12">
      <div className="md:sticky md:top-28 md:self-start">
        {intro}
        <div className="mt-10 max-w-[260px]">
          <div className="mb-3 flex items-end justify-between">
            <span className="text-xs font-semibold uppercase tracking-[.15em] text-les-cream">The journey</span>
            <span className="font-condensed text-2xl font-semibold text-les-lime">
              {pad(current)} <span className="text-les-muted">/ {pad(steps.length)}</span>
            </span>
          </div>
          <div className="h-[3px] bg-white/15" aria-hidden="true">
            <div className="h-full bg-les-lime transition-all duration-300" style={{ width: `${(current / steps.length) * 100}%` }} />
          </div>
          <p className="mt-4 text-xs text-les-muted">Select a step to explore the process.</p>
        </div>
      </div>

      <div className="space-y-3 md:space-y-2.5">
        {steps.map((s, i) => {
          const open = step === i;
          return (
            <div
              key={s.title}
              className={`overflow-hidden rounded-xl border transition-colors ${open ? "bg-[#102219]" : "bg-[#0b160f]"}`}
              style={
                open
                  ? { borderColor: half(s.color), boxShadow: `inset 3px 0 ${s.color}` }
                  : { borderColor: "#283321" }
              }
            >
              <h3>
                <button
                  type="button"
                  onClick={() => setStep(open ? null : i)}
                  aria-expanded={open}
                  aria-controls={`hiw-step-${i}`}
                  className="flex min-h-24 w-full items-center gap-5 px-5 py-5 text-left text-les-cream md:min-h-[72px] md:gap-6 md:px-6 md:py-3"
                >
                  <span
                    className={`font-condensed text-4xl font-semibold ${open ? "" : "text-[#5d7150]"}`}
                    style={open ? { color: s.color } : undefined}
                  >
                    {pad(i + 1)}
                  </span>
                  <span className="flex-1">
                    <span style={{ color: s.color }} className="mb-1.5 block text-[length:calc((min(10px,var(--les-knee,9999px))_+_max(10px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold tracking-[.15em]">
                      {s.role}
                    </span>
                    <span className="font-condensed text-[length:calc((min(25px,var(--les-knee,9999px))_+_max(25px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-semibold leading-tight">{s.short}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-lg"
                    style={{
                      borderColor: half(s.color),
                      backgroundColor: open ? s.color : "transparent",
                      color: open ? "#0b170f" : s.color,
                    }}
                  >
                    {open ? "−" : "+"}
                  </span>
                </button>
              </h3>
              {open && (
                <div id={`hiw-step-${i}`} className="pb-6 pl-[76px] pr-6 md:pb-5 md:pl-[88px]">
                  <div className="mb-4 h-px w-8 md:mb-3" style={{ background: s.color }} aria-hidden="true" />
                  <p className="mb-2 text-sm font-semibold text-les-cream">{s.title}</p>
                  <p className="text-sm leading-[1.8] text-les-muted">{s.body}</p>
                  <p className="mt-4 text-sm leading-relaxed md:mt-3" style={{ color: s.color }}>
                    {s.note}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
