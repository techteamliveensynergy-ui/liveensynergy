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
 * Home page, matching the client's Figma "Homepage Redesign - 04 Oct 2026"
 * (matched 24 Dec 2026): photo hero, how it works, the three-sided value cards,
 * live campaigns, the lime "working together" band (the only part with
 * gridlines), our bigger purpose, and the join card. The site's own header and
 * footer stay (later client feedback, FB-56/57).
 *
 * The design's sample events, sponsor counts and "ticket refund" figures aren't
 * used: campaigns come from public_live_events() (0095) and the section hides
 * when nothing is live.
 */

const STEPS = [
  {
    step: "01",
    title: "Brands Define the Objective",
    description:
      "Brands give us a research or campaign objective. We shape the survey around what they want to understand from their target audience.",
    icon: "mic" as const,
    color: TEAL,
  },
  {
    step: "02",
    title: "Artists & Organisers Share the Campaign",
    description:
      "Artists and organisers share the campaign survey to their audience through agreed social channels and event communities.",
    icon: "building" as const,
    color: YELLOW,
  },
  {
    step: "03",
    title: "Audiences Take Part",
    description:
      "Audiences participate and get exclusive incentives – from event ticket discounts to special deals, offers, and more.",
    icon: "ticket" as const,
    color: CORAL,
  },
];

const SIDES = [
  {
    name: "Brands",
    color: TEAL,
    href: "/brands",
    link: "For Brands",
    lines: ["Reach. Engage.", "Understand.", "Support."],
    body: "Connect with relevant audiences, gain meaningful consumer insight and contribute to the live-event ecosystem through your campaign.",
  },
  {
    name: "Artists & Organisers",
    color: CORAL,
    href: "/artists",
    link: "For Artists & Organisers",
    lines: ["Engage.", "Connect.", "Benefit."],
    body: "Build audience engagement through brand campaigns, with ticket incentives that give fans more reasons to attend your event.",
  },
  {
    name: "Audiences",
    color: YELLOW,
    href: "/audience",
    link: "For Audiences",
    lines: ["Participate.", "Share.", "Discover."],
    body: "Share your opinions, get involved in the campaign, and unlock exciting benefits — including ticket discounts for the event! More reasons to experience live action!",
  },
];

const HERO_LINKS = [
  { label: "For Brands", href: "/brands", icon: "building" as const, color: TEAL },
  { label: "For Artists & Organisers", href: "/artists", icon: "mic" as const, color: CORAL },
  { label: "For Audiences", href: "/audience", icon: "users" as const, color: YELLOW },
];

const VALUES = [
  ["Brand Insight", "Helping brands understand audience opinions through research."],
  ["Audience Value", "Giving eligible survey participants access to ticket discounts."],
  ["Event Engagement", "More opportunities for artists & organisers to connect with fans."],
  ["Live Connections", "Bringing brands, audiences and artists together around live experiences."],
];

const ROLES = [
  { label: "I'm a Brand", sub: "Build your campaign", color: TEAL, icon: "building" as const, href: "/auth/sign-up?role=brand" },
  { label: "I'm an Artist / Organiser", sub: "Engage with your audience more", color: CORAL, icon: "mic" as const, href: "/auth/sign-up?role=artist" },
  { label: "I'm an Audience", sub: "Participate and unlock exciting incentives", color: YELLOW, icon: "ticket" as const, href: "/auth/sign-up?role=audience" },
];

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
  const live = await getPublicLiveEvents(supabase);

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
              <span style={{ fontSize: h1Big, color: CORAL }}>Artists,</span>
            </span>
            <span className="mt-1 block leading-none" style={{ fontSize: h1Line }}>
              {"& "}
              <span style={{ color: YELLOW }}>Audiences</span>
            </span>
            <span className="mt-1 block" style={{ fontSize: h1Line }}>
              Win Together
            </span>
          </h1>

          <p className="mb-12 max-w-xl text-lg leading-relaxed text-[#f1f8f1]">
            Live En Synergy helps brands understand event audiences through surveys designed around their objectives.
            Artists and Organisers share campaigns with their communities, and eligible participants receive ticket
            discounts – creating value around live experiences.
          </p>

          <div className="flex flex-wrap gap-4">
            {HERO_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="group flex items-center gap-3 rounded-full px-7 py-3.5 font-black uppercase transition-all hover:bg-white/10"
                style={{ ...poster, fontSize: fs("1.05rem"), letterSpacing: "0.06em", border: `2px solid ${l.color}`, color: l.color }}
              >
                <Icon name={l.icon} size={19} />
                {l.label}
                <Icon name="arrow" size={17} className="transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section id="how-it-works" className="relative scroll-mt-20 overflow-hidden bg-[#0F1A10] px-6 py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <Eyebrow color={TEAL}>The Process</Eyebrow>
          <h2 className="mb-16 font-black leading-none" style={{ ...poster, fontSize: h2 }}>
            How It <span style={{ color: TEAL }}>Works</span>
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

      {/* ── Three sides ─────────────────────────────────────── */}
      <section className="px-6 py-20 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <Eyebrow color={YELLOW} className="mb-6">
            Value Ecosystem
          </Eyebrow>
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {SIDES.map((side) => (
              <li
                key={side.name}
                className="flex flex-col rounded-2xl border p-7"
                style={{ borderColor: `${side.color}22`, background: "#0F1A10" }}
              >
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.12em]" style={{ color: side.color }}>
                  {side.name}
                </p>
                <h3 className="mb-4 font-black leading-none" style={{ ...poster, fontSize: fs("2.25rem") }}>
                  {side.lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </h3>
                <p className="mb-6 text-sm leading-relaxed" style={{ color: MUTED }}>
                  {side.body}
                </p>
                <Link
                  href={side.href}
                  className="mt-auto inline-flex items-center gap-2 text-xs font-bold uppercase hover:underline"
                  style={{ color: side.color }}
                >
                  {side.link} <Icon name="arrow" size={14} />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-center font-black leading-none" style={{ ...poster, fontSize: fs("clamp(2rem,4vw,3.25rem)") }}>
            Three Sides. One <span style={{ color: YELLOW }}>Synergy.</span>
          </p>
        </div>
      </section>

      <div aria-hidden className="h-16 bg-[#0F1A10]" />

      {/* ── Live campaigns (hidden when nothing is live) ────── */}
      {live.length > 0 && (
        <section className="relative overflow-hidden px-6 py-20 lg:px-12">
          <div className="relative mx-auto max-w-6xl">
            <Eyebrow color={CORAL}>Discover</Eyebrow>
            <h2 className="mb-6 font-black leading-none" style={{ ...poster, fontSize: h2 }}>
              Explore <span style={{ color: CORAL }}>Campaigns</span>
            </h2>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <p className="max-w-lg leading-relaxed" style={{ color: MUTED }}>
                Explore participating events where audiences can take part in campaigns and access benefits such as
                ticket discounts
              </p>
              <Link
                href="/events"
                className="flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-[#F2EFE4]"
                style={{ color: MUTED }}
              >
                View All Campaigns →
              </Link>
            </div>

            <HomeEvents events={live.slice(0, 6)} />

            <div className="mt-10 text-center">
              <Link
                href="/events"
                className="inline-flex items-center gap-3 rounded-full px-8 py-3.5 font-black uppercase transition-all hover:bg-white/5"
                style={{ ...poster, fontSize: fs("1rem"), letterSpacing: "0.06em", border: "2px solid rgba(242,239,228,0.2)", color: CREAM }}
              >
                Browse all live campaigns →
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
                Live En Synergy connects brand research with live-event communities – helping brands gain insight,
                audiences access ticket discounts, and artists and organisers create more engagement around their
                events.
              </p>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-3 rounded-full px-8 py-4 font-black transition-opacity hover:opacity-90"
                style={{ ...poster, fontSize: fs("1.1rem"), letterSpacing: "0.06em", background: "#080E09", color: YELLOW }}
              >
                See How It Works <Icon name="arrow" size={19} />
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
      <section id="about" className="px-6 py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <Eyebrow color={CORAL} className="mb-10">
            Our Bigger Purpose
          </Eyebrow>
          <div className="max-w-2xl">
            <p className="mb-10 font-black leading-tight" style={{ ...poster, fontSize: fs("clamp(1.9rem,3.8vw,3.2rem)") }}>
              Live events should create more value for everyone involved. We want to give people more ways to{" "}
              <span style={{ color: YELLOW }}>engage,</span> <span style={{ color: TEAL }}>experience,</span> and{" "}
              <span style={{ color: CORAL }}>benefit</span> more from the live culture.
            </p>
            <p className="mb-5 leading-relaxed" style={{ color: MUTED }}>
              Live En Synergy is built around a simple idea: When brands, audiences and live events benefit together,
              the whole ecosystem becomes stronger.
            </p>
            <p className="leading-relaxed" style={{ color: MUTED }}>
              Our goal is to create more reasons for people to discover, engage with and attend live events. Live En
              Synergy brings together brand research, connection with artists and event organisers, and audience
              participation to create value around the experiences they care about.
            </p>
          </div>
        </div>
      </section>

      {/* ── Ready to get started ────────────────────────────── */}
      <section className="px-6 pb-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <Eyebrow color={YELLOW} className="mb-6">
            Ready to get started?
          </Eyebrow>
          <div
            className="relative overflow-hidden rounded-3xl p-10 lg:p-16"
            style={{ background: "linear-gradient(135deg, #0F1A10 0%, #162416 100%)", border: `1px solid ${YELLOW}28` }}
          >
            <div aria-hidden className="absolute right-10 top-6 hidden opacity-20 lg:block">
              <SvgWave color={YELLOW} />
            </div>
            <div aria-hidden className="absolute bottom-6 right-24 hidden rotate-12 opacity-15 lg:block">
              <SvgMic color={TEAL} size={40} />
            </div>

            <div className="relative grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
              <div>
                <h2 className="mb-5 font-black leading-none" style={{ ...poster, fontSize: fs("clamp(2.8rem,5vw,4.5rem)") }}>
                  Be Part
                  <br />
                  of the
                  <br />
                  <span style={{ color: YELLOW }}>Synergy.</span>
                </h2>
                <p className="max-w-sm text-lg leading-relaxed" style={{ color: MUTED }}>
                  Build a campaign, engage your event audience or explore opportunities to take part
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
