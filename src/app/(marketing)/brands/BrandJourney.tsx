"use client";

import { useState } from "react";

type Step = { num: string; actor: string; title: string; desc: string };

const STEPS: Step[] = [
  { num: "01", actor: "BRAND", title: "Research Objectives", desc: "You define what you want to discover about your audiences, giving your campaign a clear purpose and direction." },
  { num: "02", actor: "LIVE EN SYNERGY", title: "Survey Design", desc: "We bring your objectives to life through a custom-designed questionnaire and branded campaign experience." },
  { num: "03", actor: "ARTIST & EVENT", title: "Audience Promotion", desc: "Participating artists and event organisers introduce the campaign to their audiences, helping bring your brand into the live-event community." },
  { num: "04", actor: "AUDIENCE", title: "Survey Participation", desc: "Audiences take part by sharing their opinions, preferences and feedback through the campaign survey." },
  { num: "05", actor: "AUDIENCE", title: "Incentives & Event Engagement", desc: "Eligible participants can enjoy event-ticket discounts or other approved benefits, creating additional opportunities to engage with participating live events." },
  { num: "06", actor: "BRAND", title: "Insights & Reporting", desc: "You receive anonymised survey responses, aggregated insights and campaign reporting to help you better understand your audiences." },
];

function actorColor(actor: string) {
  if (actor === "BRAND" || actor === "LIVE EN SYNERGY") return "#2DD4BF";
  if (actor === "ARTIST & EVENT") return "var(--color-les-coral)";
  return "var(--color-les-lime)";
}

/** The "Bringing value at every connection" timeline: one open step at a time. */
export function BrandJourney() {
  const [active, setActive] = useState(-1);
  const stage = active >= 0 ? String(active + 1).padStart(2, "0") : "00";

  return (
    <div className="relative mx-auto grid max-w-[1200px] items-start gap-12 lg:grid-cols-[0.72fr_1.28fr] xl:gap-20">
      <div className="lg:sticky lg:top-28">
        <div className="mb-5 flex items-center gap-4">
          <p className="br-eyebrow text-[var(--color-les-lime)]">From objective to insight</p>
          <div className="hidden h-px flex-1 bg-[var(--color-les-lime)]/30 xl:block" />
        </div>
        <h2 className="les-poster leading-[0.94] text-[var(--color-les-cream)]" style={{ fontSize: "clamp(48px, 6vw, 86px)" }}>
          Bringing
          <br />
          Value at Every
          <br />
          <span className="text-[var(--color-les-lime)]">Connection.</span>
        </h2>
        <div className="mt-12 max-w-[320px]" aria-hidden>
          <div className="mb-3 flex items-end justify-between">
            <p className="text-[12px] font-black tracking-[0.2em] text-[var(--color-les-cream)]">
              {active >= 0 ? `STAGE ${stage}` : "EXPLORE"}
            </p>
            <p className="les-poster text-[28px] leading-none text-[var(--color-les-line)]">{stage} / 06</p>
          </div>
          <div className="h-[3px] overflow-hidden bg-[var(--color-les-line)]">
            <div
              className="h-full bg-[var(--color-les-lime)] transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: active >= 0 ? `${((active + 1) / STEPS.length) * 100}%` : "0%" }}
            />
          </div>
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {STEPS.map((step, i) => {
          const isActive = active === i;
          const color = actorColor(step.actor);
          const panelId = `br-journey-${step.num}`;
          return (
            <li
              key={step.num}
              className="group relative overflow-hidden rounded-[14px] border transition-[transform,border-color,box-shadow] duration-300 hover:translate-x-1 motion-reduce:hover:translate-x-0"
              style={{
                borderColor: isActive ? color : "var(--color-les-line)",
                background: isActive
                  ? `linear-gradient(105deg, color-mix(in srgb, ${color} 8%, transparent), var(--color-les-panel) 48%)`
                  : "#0b110c",
                boxShadow: isActive ? `0 18px 55px color-mix(in srgb, ${color} 7%, transparent)` : "none",
              }}
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-0 w-1 origin-center transition-transform duration-300 ${
                  isActive ? "scale-y-100" : "scale-y-0 group-hover:scale-y-100"
                }`}
                style={{ background: color }}
              />
              <button
                type="button"
                aria-expanded={isActive}
                aria-controls={isActive ? panelId : undefined}
                onClick={() => setActive(isActive ? -1 : i)}
                className="flex w-full items-center gap-5 px-6 py-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-les-lime)] sm:gap-7 sm:px-8"
              >
                <span
                  className="les-poster shrink-0 leading-none transition-[color,transform] duration-300 group-hover:-translate-y-0.5"
                  style={{ fontSize: "clamp(38px, 4vw, 58px)", color: isActive ? color : "var(--color-les-line)" }}
                >
                  {step.num}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="mb-2 block text-[12px] font-black tracking-widest" style={{ color }}>
                    {step.actor}
                  </span>
                  <span className="les-poster block text-[25px] leading-tight text-[var(--color-les-cream)] lg:text-[31px]">
                    {step.title}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,color] duration-300 ${
                    isActive ? "rotate-45" : "group-hover:scale-110"
                  }`}
                  style={{
                    borderColor: color,
                    color: isActive ? "var(--color-les-ink)" : color,
                    background: isActive ? color : "transparent",
                  }}
                >
                  <span className="text-[20px] leading-none">+</span>
                </span>
              </button>
              {isActive && (
                <div id={panelId} className="br-fade-up px-6 pb-7 sm:px-8 sm:pl-[calc(2rem+58px+28px)]">
                  <div aria-hidden className="mb-4 h-px w-12" style={{ background: color }} />
                  <p className="max-w-[580px] text-[15px] leading-[1.75] text-[var(--color-les-muted)]">{step.desc}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
