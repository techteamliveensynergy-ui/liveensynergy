import Link from "next/link";
import { EventBanner } from "@/components/EventBanner";
import { formatEventDateTime } from "@/lib/event-time";
import { eventImage } from "@/lib/event-images";
import type { PublicLiveEvent } from "@/lib/public-event";

/** Cards for live campaigns from public_live_events() (0095) — home, /audience. */
export function LiveEventCards({ events }: { events: PublicLiveEvent[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => {
        const image = eventImage(e.banner_url, e.category, e.name);
        const when = formatEventDateTime({ date: e.event_date, time: e.start_time, timeZone: e.timezone });
        return (
          <Link
            key={e.id}
            href={`/events/${e.id}`}
            className="les-lift block overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] hover:border-[var(--color-les-lime)]"
          >
            <EventBanner src={image.src} alt={image.alt} className="h-44 w-full" />
            <div className="space-y-2 p-5">
              {(e.brand_name || e.artist_name) && (
                <p className="flex items-center gap-2 text-sm font-bold text-[var(--color-les-lime)]">
                  {e.brand_logo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.brand_logo_url} alt="" className="h-6 w-6 rounded bg-white object-contain p-0.5" />
                  )}
                  <span className="truncate">{[e.brand_name, e.artist_name].filter(Boolean).join(" × ")}</span>
                </p>
              )}
              <h3 className="les-poster text-[length:calc((min(26px,var(--les-knee,9999px))_+_max(26px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[var(--color-les-cream)]">{e.name}</h3>
              <p className="text-sm text-[var(--color-les-muted)]">
                {[when ?? "Date to be confirmed", e.venue].filter(Boolean).join(" · ")}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
