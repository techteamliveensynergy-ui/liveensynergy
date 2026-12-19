import type { ReactNode } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getPublicLiveEvents } from "@/lib/public-event";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";
import { publicOrigin } from "@/lib/public-origin";
import { HomeEvents } from "./HomeEvents";
import {
  CORAL,
  CREAM,
  fs,
  Icon,
  MUTED,
  PINK,
  poster,
  SvgMic,
  SvgSpotlight,
  SvgStar,
  SvgTicket,
  SvgWave,
  TEAL,
  YELLOW,
} from "./home-design";
import "./home.css";

export const metadata = pageMetadata({
  path: "/",
  title: "Live En Synergy | Where Brands, Artists & Audiences Win Together",
  description:
    "Live En Synergy connects brands, artists and audiences through interactive research, audience engagement and brand-funded incentives linked to live events.",
});

/**
 * Home page, Dec 2026 design (Figma Make export in
 * Figma/Figma/Homepage (Dec 2026 Figma Make)/app/App.tsx): photo hero with the
 * coloured headline, how it works, live events, the lime "working together"
 * band, our bigger purpose, and the join cards. Layout, colours and sizes are
 * the export's; sizes go through fs() so they follow the public text scale.
 *
 * The export's sample content is replaced with the platform's real content
 * (client, 18 Dec): live events come from public_live_events() (0095) and the
 * section hides when nothing is live; its invented statistics, founder quote
 * and "ticket refund / paid to attend" claims are dropped for the platform's
 * own wording (discount codes for eligible, quality-checked survey responses).
 * The lime band uses the Figma page's "Built to Create Value Together" copy and,
 * as asked, carries the same gridlines as the rest of the page. The site's own
 * header and footer stay (the export's are a mock of them).
 */

const STEPS = [
  {
    step: "01",
    title: "A Brand Chooses a Package",
    description:
      "The brand picks a campaign package and tells us its objective, target audience, location and what it wants to learn. Our team sets up the campaign and its research survey.",
    icon: "building" as const,
    color: TEAL,
  },
  {
    step: "02",
    title: "We Match It to Live Events",
    description:
      "We select suitable artists' and organisers' events and audiences. The artist or organiser shares the campaign with their audience through the agreed channels, such as social media posts.",
    icon: "mic" as const,
    color: YELLOW,
  },
  {
    step: "03",
    title: "Audiences Take Part",
    description:
      "Fans answer the brand's survey. Responses that pass our quality check earn a ticket discount code, and the brand gets the insights.",
    icon: "ticket" as const,
    color: CORAL,
  },
];

const VALUES = [
  ["Brand Insight", "Helping brands understand audience opinions through research."],
  ["Audience Value", "Giving eligible survey participants access to ticket discounts."],
  ["Event Engagement", "More opportunities for artists & organisers to connect with fans."],
  ["Live Connections", "Bringing brands, audiences and artists together around live experiences."],
];

const PRINCIPLES = [
  { label: "Quality-Checked", desc: "Every survey response is checked before a discount code is issued.", icon: "shield" as const, color: TEAL },
  { label: "Private by Design", desc: "Brands see responses without participants' direct contact details.", icon: "eye" as const, color: YELLOW },
  { label: "Run End to End", desc: "We design the survey, match the events, issue the codes and write the report.", icon: "zap" as const, color: CORAL },
];

const ROLES = [
  { label: "I'm an Artist / Organiser", sub: "List your events and get matched with brand campaigns", color: TEAL, icon: "mic" as const, href: "/auth/sign-up?role=artist" },
  { label: "I'm a Brand", sub: "Reach live-event audiences and learn what they think", color: YELLOW, icon: "building" as const, href: "/auth/sign-up?role=brand" },
  { label: "I'm an Audience Member", sub: "Share your view and unlock ticket discounts", color: CORAL, icon: "ticket" as const, href: "/auth/sign-up?role=audience" },
];

const gbp = (n: number) => `£${Number(n).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

/** The design's eyebrow: a short rule and spaced capitals. */
function Eyebrow({ color, children, className = "mb-4" }: { color: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="h-px w-10" style={{ background: color }} />
      <span className="text-xs font-bold uppercase tracking-[0.32em]" style={{ color }}>
        {children}
      </span>
    </div>
  );
}

export default async function HomePage() {
  const supabase = await createClient();
  const [live, { data: pkgRows }] = await Promise.all([
    getPublicLiveEvents(supabase),
    supabase.from("campaign_packages").select("price_gbp").eq("is_active", true).not("price_gbp", "is", null),
  ]);
  const prices = ((pkgRows ?? []) as { price_gbp: number }[]).map((p) => Number(p.price_gbp));
  const fromPrice = prices.length ? Math.min(...prices) : null;

  // The hero's fact row: true statements only (the design's figures were samples).
  const facts = [
    ...(fromPrice != null ? [{ value: gbp(fromPrice), label: "Campaign packages from, ex. VAT" }] : []),
    { value: "Quality-checked", label: "Every survey response" },
    { value: "Anonymised", label: "Research for brands" },
    { value: "Ticket discounts", label: "For eligible participants" },
  ];

  // Who we are, for search engines (brand-name results): Organization + WebSite.
  const origin = publicOrigin();
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: origin,
      logo: `${origin}/icon.png`,
      description: SITE_DESCRIPTION,
    },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: origin },
  ];

  const h1Big = fs("clamp(3.4rem,9.5vw,9rem)");
  const h1Line = fs("clamp(2.8rem,7vw,6.5rem)");
  const h2 = fs("clamp(2.4rem,5vw,4rem)");

  return (
    <div className="overflow-x-hidden bg-[#080E09] font-display text-[#F2EFE4]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative flex min-h-[calc(100svh-76px)] flex-col justify-center overflow-hidden px-6 pb-16 pt-16 lg:px-12">
        <div aria-hidden className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1920&h=1080&fit=crop&auto=format"
            alt=""
            className="h-full w-full object-cover"
            fetchPriority="high"
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(160deg, rgba(8,14,9,0.88) 0%, rgba(8,14,9,0.72) 55%, rgba(8,14,9,0.96) 100%)" }}
          />
          <div className="hm-grid hm-grid-cream" />
        </div>

        <div aria-hidden className="absolute right-10 top-16 hidden rotate-6 opacity-50 md:block lg:right-24">
          <SvgMic color={TEAL} size={52} />
        </div>
        <div aria-hidden className="absolute bottom-28 right-16 hidden -rotate-12 opacity-35 md:block lg:right-40">
          <SvgStar color={YELLOW} size={64} />
        </div>
        <div aria-hidden className="absolute left-6 top-32 hidden opacity-25 lg:left-16 lg:block">
          <SvgWave color={CORAL} />
        </div>
        <div aria-hidden className="absolute bottom-16 left-10 hidden rotate-3 opacity-30 lg:block">
          <SvgTicket color={PINK} size={72} />
        </div>

        <div className="relative mx-auto w-full max-w-6xl">
          <Eyebrow color={YELLOW} className="mb-8">
            Audience research &amp; engagement, powered by live events
          </Eyebrow>

          <h1 className="mb-8 font-black leading-[0.9]" style={poster}>
            <span className="block" style={{ fontSize: h1Line }}>
              Where
            </span>
            <span className="flex flex-wrap items-baseline gap-x-3 lg:gap-x-5">
              <span style={{ fontSize: h1Big, color: TEAL }}>Brands,</span>
              <span style={{ fontSize: h1Big, color: "transparent", WebkitTextStroke: `3px ${CORAL}` }}>Artists,</span>
            </span>
            <span className="mt-1 block leading-none" style={{ fontSize: h1Line }}>
              {"& "}
              <span style={{ color: YELLOW }}>Audiences</span>
            </span>
            <span className="mt-1 flex items-baseline gap-4" style={{ fontSize: h1Line }}>
              <span style={{ color: CORAL }}>Win</span>
              <span>Together</span>
            </span>
          </h1>

          <p className="mb-12 max-w-xl text-lg leading-relaxed text-[#f1f8f1]">
            Live En Synergy connects brands, event audiences, artists and event partners through audience research,
            meaningful engagement and campaign benefits — creating value across the live-event ecosystem.
          </p>

          <div className="mb-12 flex flex-wrap gap-4">
            <Link
              href="/auth/sign-up?role=artist"
              className="group flex items-center gap-3 rounded-full px-7 py-3.5 font-black transition-opacity hover:opacity-90"
              style={{ ...poster, fontSize: fs("1.05rem"), letterSpacing: "0.06em", background: YELLOW, color: "#080E09" }}
            >
              <Icon name="mic" size={19} />
              JOIN AS ARTIST
              <Icon name="arrow" size={17} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/auth/sign-up?role=brand"
              className="flex items-center gap-3 rounded-full px-7 py-3.5 font-black transition-all hover:bg-white/10"
              style={{ ...poster, fontSize: fs("1.05rem"), letterSpacing: "0.06em", border: `2px solid ${TEAL}`, color: TEAL }}
            >
              <Icon name="building" size={19} />
              JOIN AS BRAND
            </Link>
            <Link
              href="/auth/sign-up?role=audience"
              className="flex items-center gap-3 rounded-full px-7 py-3.5 font-black transition-all hover:bg-white/10"
              style={{ ...poster, fontSize: fs("1.05rem"), letterSpacing: "0.06em", border: "2px solid rgba(242,239,228,0.2)", color: CREAM }}
            >
              <Icon name="users" size={19} />
              JOIN AS AUDIENCE
            </Link>
          </div>

          <dl className="flex flex-wrap gap-x-10 gap-y-4 border-t pt-8" style={{ borderColor: "rgba(242,239,228,0.1)" }}>
            {facts.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-black leading-none" style={poster}>
                  {s.value}
                </dd>
                <dd className="mt-1 text-xs tracking-wide" style={{ color: MUTED }}>
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section id="how-it-works" className="relative scroll-mt-20 overflow-hidden bg-[#0F1A10] px-6 py-24 lg:px-12">
        <div aria-hidden className="hm-grid hm-grid-cream hm-grid-faint" />
        <div className="relative mx-auto max-w-6xl">
          <Eyebrow color={TEAL}>The Process</Eyebrow>
          <h2 className="mb-16 font-black leading-none" style={{ ...poster, fontSize: h2 }}>
            How It <span style={{ color: YELLOW }}>Works</span>
          </h2>

          <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.step} className="relative">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -left-1 -top-7 select-none font-black leading-none opacity-[0.05]"
                  style={{ ...poster, fontSize: fs("9rem"), color: s.color }}
                >
                  {s.step}
                </div>
                <div
                  className="relative h-full rounded-2xl border p-8 transition-colors hover:border-white/20"
                  style={{ borderColor: `${s.color}22`, background: "rgba(8,14,9,0.6)" }}
                >
                  <div
                    className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl"
                    style={{ background: `${s.color}18`, border: `1px solid ${s.color}35`, color: s.color }}
                  >
                    <Icon name={s.icon} />
                  </div>
                  <div className="mb-3 font-black tracking-[0.3em]" style={{ fontSize: fs("0.68rem"), color: s.color }}>
                    {s.step}
                  </div>
                  <h3 className="mb-3 text-xl font-black" style={poster}>
                    {s.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: MUTED }}>
                    {s.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Live events (hidden when nothing is live) ────────── */}
      {live.length > 0 && (
        <section className="relative overflow-hidden px-6 py-24 lg:px-12 lg:py-14">
          <div aria-hidden className="hm-grid hm-grid-cream hm-grid-faint" />
          <div className="relative mx-auto max-w-6xl">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-6">
              <div>
                <Eyebrow color={YELLOW}>Discover</Eyebrow>
                <h2 className="font-black leading-none" style={{ ...poster, fontSize: h2 }}>
                  Find Your Next
                  <br />
                  <span style={{ color: CORAL }}>Event</span>
                </h2>
              </div>
              <Link
                href="/events"
                className="mb-1 flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-[#F2EFE4]"
                style={{ color: MUTED }}
              >
                View All Events →
              </Link>
            </div>

            <p className="mb-8 max-w-lg leading-relaxed lg:mb-5" style={{ color: MUTED }}>
              Live campaigns from our brand partners. Answer the short survey and, once your response passes our quality
              check, get a ticket discount.
            </p>

            <HomeEvents events={live.slice(0, 3)} />

            <div className="mt-12 text-center lg:mt-8">
              <Link
                href="/events"
                className="inline-flex items-center gap-3 rounded-full px-8 py-3.5 font-black transition-all hover:bg-white/5"
                style={{ ...poster, fontSize: fs("1rem"), letterSpacing: "0.06em", border: "2px solid rgba(242,239,228,0.2)", color: CREAM }}
              >
                BROWSE ALL UPCOMING EVENTS →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Working together (lime band, with the page's gridlines) ── */}
      <section className="relative overflow-hidden px-6 py-28 lg:px-12" style={{ background: YELLOW }}>
        <div aria-hidden className="hm-grid" />
        <div aria-hidden className="absolute right-8 top-8 hidden -rotate-12 opacity-20 lg:block">
          <SvgSpotlight color="#080E09" />
        </div>
        <div aria-hidden className="absolute bottom-8 left-8 hidden rotate-6 opacity-15 lg:block">
          <SvgStar color="#080E09" size={80} />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow color="#080E09" className="mb-6">
                Working Together
              </Eyebrow>
              <h2 className="mb-6 font-black leading-none text-[#080E09]" style={{ ...poster, fontSize: fs("clamp(2.8rem,5.5vw,5rem)") }}>
                Built to
                <br />
                Create Value
                <br />
                Together
              </h2>
              <p className="mb-8 max-w-md text-lg leading-relaxed text-[#080E09]/70">
                Live En Synergy connects brand research with live event communities — helping brands gain insight,
                audiences access ticket discounts, and artists and organisers create more engagement around their
                events.
              </p>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-3 rounded-full px-8 py-4 font-black transition-opacity hover:opacity-90"
                style={{ ...poster, fontSize: fs("1.1rem"), letterSpacing: "0.06em", background: "#080E09", color: YELLOW }}
              >
                SEE HOW IT WORKS <Icon name="arrow" size={19} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {VALUES.map(([title, body]) => (
                <div key={title} className="rounded-2xl p-7" style={{ background: "rgba(8,14,9,0.1)" }}>
                  <h3 className="mb-2 font-black leading-none text-[#080E09]" style={{ ...poster, fontSize: fs("1.75rem") }}>
                    {title}
                  </h3>
                  <p className="text-sm font-medium text-[#080E09]/65">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Our bigger purpose ──────────────────────────────── */}
      <section id="about" className="relative overflow-hidden px-6 py-28 lg:px-12">
        <div aria-hidden className="hm-grid hm-grid-cream hm-grid-faint" />
        <div aria-hidden className="pointer-events-none absolute right-0 top-16 opacity-[0.04]">
          <div className="font-black leading-none" style={{ ...poster, fontSize: fs("22rem"), color: TEAL }}>
            M
          </div>
        </div>

        <div className="relative mx-auto max-w-6xl">
          <Eyebrow color={CORAL} className="mb-10">
            Our Bigger Purpose
          </Eyebrow>

          <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-black leading-tight" style={{ ...poster, fontSize: fs("clamp(1.9rem,3.8vw,3.2rem)") }}>
                Live events are better when everyone gets something from them. <span style={{ color: TEAL }}>Brands</span>{" "}
                gain <span style={{ color: YELLOW }}>insight,</span> <span style={{ color: YELLOW }}>audiences</span> gain
                value, and <span style={{ color: CORAL }}>artists &amp; events</span> gain support.
              </p>
              <Link
                href="/about"
                className="mt-10 inline-flex items-center gap-2 text-sm font-semibold transition-colors hover:text-[#F2EFE4]"
                style={{ color: YELLOW }}
              >
                About Live En Synergy →
              </Link>
            </div>

            <div className="lg:col-span-5">
              <p className="mb-5 leading-relaxed" style={{ color: MUTED }}>
                Live En Synergy is an audience engagement and brand insights platform that brings brands, artists, event
                organisers and audiences together through interactive research campaigns linked to live events.
              </p>
              <p className="mb-8 leading-relaxed" style={{ color: MUTED }}>
                Brands connect with audiences and gather meaningful insights through branded surveys; audiences take
                part and receive event-related incentives, such as ticket discounts; artists and organisers bring more
                engagement to their events.
              </p>

              <div className="flex flex-col gap-5">
                {PRINCIPLES.map((v) => (
                  <div
                    key={v.label}
                    className="flex items-start gap-4 rounded-xl p-4"
                    style={{ background: `${v.color}0C`, border: `1px solid ${v.color}20` }}
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{ background: `${v.color}20`, color: v.color }}
                    >
                      <Icon name={v.icon} size={18} />
                    </div>
                    <div>
                      <div className="mb-0.5 text-base font-black leading-tight" style={poster}>
                        {v.label}
                      </div>
                      <div className="text-xs" style={{ color: MUTED }}>
                        {v.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Ready to get started ────────────────────────────── */}
      <section className="bg-[#0F1A10] px-6 py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div
            className="relative overflow-hidden rounded-3xl p-10 lg:p-16"
            style={{ background: "linear-gradient(135deg, #0F1A10 0%, #162416 100%)", border: `1px solid ${YELLOW}28` }}
          >
            <div aria-hidden className="hm-grid hm-grid-cream hm-grid-faint" />
            <div aria-hidden className="absolute right-10 top-6 hidden opacity-20 lg:block">
              <SvgWave color={YELLOW} />
            </div>
            <div aria-hidden className="absolute bottom-6 right-24 hidden rotate-12 opacity-15 lg:block">
              <SvgMic color={TEAL} size={40} />
            </div>

            <div className="relative grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
              <div>
                <Eyebrow color={YELLOW} className="mb-5">
                  Join Today
                </Eyebrow>
                <h2 className="mb-5 font-black leading-none" style={{ ...poster, fontSize: fs("clamp(2.8rem,5vw,4.5rem)") }}>
                  Ready to
                  <br />
                  Get
                  <br />
                  <span style={{ color: YELLOW }}>Started?</span>
                </h2>
                <p className="max-w-sm text-lg leading-relaxed" style={{ color: MUTED }}>
                  Join the artists, organisers, brands and audiences changing how live events work.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                {ROLES.map((r) => (
                  <Link
                    key={r.label}
                    href={r.href}
                    className="group flex items-center justify-between rounded-2xl border p-5 transition-all hover:scale-[1.02]"
                    style={{ borderColor: `${r.color}30`, background: `${r.color}0A` }}
                  >
                    <span className="flex items-center gap-4">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                        style={{ background: `${r.color}20`, color: r.color }}
                      >
                        <Icon name={r.icon} />
                      </span>
                      <span>
                        <span className="block text-lg font-black leading-tight" style={{ ...poster, color: r.color }}>
                          {r.label}
                        </span>
                        <span className="block text-xs" style={{ color: MUTED }}>
                          {r.sub}
                        </span>
                      </span>
                    </span>
                    <Icon name="arrow" size={18} className="transition-transform group-hover:translate-x-1" style={{ color: r.color }} />
                  </Link>
                ))}

                <p className="pt-1 text-center text-xs" style={{ color: MUTED }}>
                  Already have an account?{" "}
                  <Link href="/auth/sign-in" className="font-semibold transition-colors hover:text-[#F2EFE4]" style={{ color: YELLOW }}>
                    Sign in here
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
