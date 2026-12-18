"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { EventBanner } from "@/components/EventBanner";
import { formatEventDateTime } from "@/lib/event-time";
import { eventImage } from "@/lib/event-images";
import type { PublicLiveEvent } from "@/lib/public-event";
import { fs, poster, TEAL, YELLOW } from "./home-design";

/**
 * "Find Your Next Event" grid from the Dec 2026 homepage design: filter pills
 * + event cards, fed by public_live_events() (0095) instead of the design's
 * sample events. The pills are built from the live events' own categories
 * and only show when there is more than one to choose from.
 */
export function HomeEvents({ events }: { events: PublicLiveEvent[] }) {
  const categories = useMemo(
    () => Array.from(new Set(events.map((e) => e.category?.trim()).filter((c): c is string => !!c))),
    [events],
  );
  const [active, setActive] = useState("All");
  const shown = active === "All" ? events : events.filter((e) => e.category?.trim() === active);

  return (
    <>
      {categories.length > 1 && (
        <div className="mb-10 flex flex-wrap gap-2 lg:mb-6">
          {["All", ...categories].map((f) => {
            const on = active === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setActive(f)}
                aria-pressed={on}
                className="rounded-full px-4 py-1.5 font-black tracking-wide transition-all"
                style={{
                  ...poster,
                  fontSize: fs("14px"),
                  letterSpacing: "0.05em",
                  background: on ? YELLOW : "transparent",
                  color: on ? "#080E09" : "rgba(242,239,228,0.45)",
                  border: on ? `2px solid ${YELLOW}` : "2px solid rgba(242,239,228,0.12)",
                }}
              >
                {f.toUpperCase()}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((ev) => {
          const image = eventImage(ev.banner_url, ev.category, ev.name);
          const when = formatEventDateTime({ date: ev.event_date, time: ev.start_time, timeZone: ev.timezone });
          const who = [ev.brand_name, ev.artist_name].filter(Boolean).join(" × ");
          return (
            <Link
              key={ev.id}
              href={`/events/${ev.id}`}
              className="group overflow-hidden rounded-2xl border transition-all hover:-translate-y-1 hover:border-white/25"
              style={{ borderColor: "rgba(242,239,228,0.1)", background: "#0F1A10" }}
            >
              <div className="relative overflow-hidden">
                <EventBanner
                  src={image.src}
                  alt={image.alt}
                  className="h-48 w-full lg:h-40 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F1A10]/80 to-transparent" />
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-1 font-black"
                  style={{
                    ...poster,
                    fontSize: fs("11.2px"),
                    letterSpacing: "0.06em",
                    background: `${TEAL}22`,
                    color: TEAL,
                    border: `1px solid ${TEAL}44`,
                  }}
                >
                  {ev.is_open ? "OPEN" : "LIVE"}
                </span>
                {ev.category && (
                  <span
                    className="absolute bottom-3 right-3 rounded-full px-2.5 py-1 font-black"
                    style={{ ...poster, fontSize: fs("11.2px"), letterSpacing: "0.06em", background: "rgba(8,14,9,0.85)", color: YELLOW }}
                  >
                    {ev.category.toUpperCase()}
                  </span>
                )}
              </div>

              <div className="p-5">
                <h3 className="mb-0.5 text-lg font-black leading-tight text-[#F2EFE4]" style={poster}>
                  {ev.name}
                </h3>
                {who && <p className="mb-4 text-xs text-[#7A8C7A]">{who}</p>}
                {ev.venue && <p className="mb-1.5 text-xs text-[#7A8C7A]">{ev.venue}</p>}
                <p className="mb-4 text-xs text-[#7A8C7A]">{when ?? "Date to be confirmed"}</p>
                <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "rgba(242,239,228,0.1)" }}>
                  <p className="text-xs font-bold" style={{ color: YELLOW }}>
                    Take part · get a ticket discount
                  </p>
                  <span
                    aria-hidden
                    className="flex h-8 w-8 items-center justify-center rounded-full transition-colors group-hover:bg-[#D4F040]/20"
                    style={{ border: `1px solid ${YELLOW}44`, color: YELLOW }}
                  >
                    →
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
