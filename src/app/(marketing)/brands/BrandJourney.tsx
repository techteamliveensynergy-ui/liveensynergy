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

/** The design's hex per actor (hex, because the active card appends an alpha byte). */
function actorColor(actor: string) {
  if (actor === "BRAND" || actor === "LIVE EN SYNERGY") return "#2DD4BF";
  if (actor === "ARTIST & EVENT") return "#FF3C5A";
  return "#D4F040";
}

/** The "Bringing value at every connection" timeline: one open step at a time. */
export function BrandJourney() {
  const [active, setActive] = useState(-1);
  const stage = active >= 0 ? String(active + 1).padStart(2, "0") : "00";

  return (
    <div className="relative mx-auto grid max-w-[1200px] items-start gap-12 lg:grid-cols-[0.72fr_1.28fr] xl:gap-20">
      <div className="lg:sticky lg:top-28">
        <div className="mb-5 flex items-center gap-4">
          <p className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-[calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] tracking-[calc((min(3.84px,var(--les-knee,9999px))_+_max(3.84px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[#d4f040]">FROM OBJECTIVE TO INSIGHT</p>
          <div aria-hidden className="hidden h-px flex-1 bg-[#d4f040]/30 xl:block" />
        </div>
        <h2 className="font-poster font-black leading-[0.94] text-[#f2efe4]" style={{ fontSize: "calc((min(clamp(56px, 6vw, 86px),var(--les-knee,9999px)) + max(clamp(56px, 6vw, 86px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
          Bringing
          <br />
          Value at Every
          <br />
          <span className="text-[#d4f040]">Connection.</span>
        </h2>
        <div className="mt-12 max-w-[320px]">
          <div className="mb-3 flex items-end justify-between">
            <p className="text-[length:calc((min(12px,var(--les-knee,9999px))_+_max(12px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black tracking-[0.2em] text-[#f2efe4]">{active >= 0 ? `STAGE ${stage}` : "EXPLORE"}</p>
            <p className="font-poster text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#2e4028]">{stage} / 06</p>
          </div>
          <div aria-hidden className="h-[3px] overflow-hidden bg-[#2e4028]">
            <div
              className="h-full bg-[#d4f040] transition-[width] duration-500 ease-out motion-reduce:transition-none"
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
              className="group relative cursor-pointer overflow-hidden rounded-[14px] border border-[#2e4028] transition-[transform,border-color,box-shadow] duration-300 hover:translate-x-1 motion-reduce:hover:translate-x-0"
              style={{
                borderColor: isActive ? color : "#2e4028",
                background: isActive ? `linear-gradient(105deg, ${color}14, #101b11 48%)` : "#0b110c",
                boxShadow: isActive ? `0 18px 55px ${color}12` : "none",
              }}
            >
              <div
                aria-hidden
                className={`absolute bottom-0 left-0 top-0 w-1 origin-center transition-transform duration-300 ${
                  isActive ? "scale-y-100" : "scale-y-0 group-hover:scale-y-100"
                }`}
                style={{ background: color }}
              />
              <button
                type="button"
                aria-expanded={isActive}
                aria-controls={isActive ? panelId : undefined}
                onClick={() => setActive(isActive ? -1 : i)}
                className="flex w-full cursor-pointer items-center gap-5 px-6 py-4 text-left lg:py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d4f040] sm:gap-7 sm:px-8"
              >
                <span
                  className="block shrink-0 font-poster font-black leading-none max-sm:text-[22px]! transition-[color,transform] duration-300 group-hover:-translate-y-0.5"
                  style={{ fontSize: "calc((min(clamp(38px, 4vw, 58px),var(--les-knee,9999px)) + max(clamp(38px, 4vw, 58px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))", color: isActive ? color : "#2e4028" }}
                >
                  {step.num}
                </span>
                <span className="block min-w-0 flex-1">
                  <span className="mb-2 block max-sm:mb-1 text-[length:calc((min(12px,var(--les-knee,9999px))_+_max(12px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] tracking-widest" style={{ fontWeight: 900, color }}>
                    {step.actor}
                  </span>
                  <span className="block font-poster text-[length:calc((min(25px,var(--les-knee,9999px))_+_max(25px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight text-[#f2efe4] max-sm:text-[16px] lg:text-[length:calc((min(31px,var(--les-knee,9999px))_+_max(31px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]">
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
                    color: isActive ? "#080e09" : color,
                    background: isActive ? color : "transparent",
                  }}
                >
                  <span className="text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none">+</span>
                </span>
              </button>
              {isActive && (
                <div id={panelId} className="br-fade-up px-6 pb-7 sm:px-8 sm:pl-[calc(2rem+58px+28px)]">
                  <div aria-hidden className="mb-4 h-px w-12" style={{ background: color }} />
                  <p className="max-w-[580px] text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.75] text-[#a7b2a2]">{step.desc}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
