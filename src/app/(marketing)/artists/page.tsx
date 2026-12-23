import Link from "next/link";
import { ArtistsFaq, type ArtistsFaqItem } from "./ArtistsFaq";
import "./artists.css";
import { pageMetadata } from "@/lib/seo";

/**
 * Artists & Organisers landing page (/artists), ported class-for-class from
 * the client's Figma Make design "Artist & Organisers Page"
 * (Figma/Figma/Artist & Organisers Page/src - Artists & Organisers Page/ArtistsPage.tsx).
 * Colours, sizes, paddings and containers are the design's own values, not
 * site tokens, so the page renders the same as the design. Artists and event
 * organisers share one account type (`artist`), so every sign-up CTA goes to
 * ?role=artist. The public profile route artists/[id] is a sibling and
 * unrelated.
 *
 * Weight note: the design loads Big Shoulders Display at 900 only, so its
 * `font-bold` / `font-semibold` poster lines actually render with the 900
 * face. They are font-black here so they look the same.
 */

export const metadata = pageMetadata({
  path: "/artists",
  title: "Artist & Event Organiser Partnerships | Live En Synergy",
  description:
    "Partner with Live En Synergy to bring brand-funded audience engagement campaigns and event incentives to your live events and audiences.",
});

const SIGN_UP = "/auth/sign-up?role=artist";

// The design's un-styled glyphs (list arrows) use Tailwind's default sans stack.
const SYSTEM_SANS =
  'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"';

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#f2efe4]";

// ─── Shared primitives ───────────────────────────────────────────────────────

function PrimaryLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`group relative inline-flex h-14 cursor-pointer items-center gap-3 overflow-hidden rounded-none border border-[#080e09] bg-[#d4f040] px-7 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold uppercase tracking-widest text-[#080e09] transition-all hover:border-[#d4f040] hover:bg-[#080e09] hover:text-[#d4f040] ${FOCUS} ${className}`}
    >
      {label}
    </Link>
  );
}

function SecondaryLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`group relative inline-flex h-14 cursor-pointer items-center gap-3 rounded-none border-2 border-[#080e09] bg-transparent px-7 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold uppercase tracking-widest text-[#080e09] transition-all hover:bg-[#080e09] hover:text-[#f2efe4] ${FOCUS} ${className}`}
    >
      {label}
    </Link>
  );
}

/** The design's section label: DM Sans 13px, 3.84px tracking, weight 900, lime. */
function SectionLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={`text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal uppercase text-[#d4f040] ${className}`}
      style={{ letterSpacing: "3.84px", fontWeight: 900 }}
    >
      {children}
    </p>
  );
}

function BracketCard({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <div className="ao-bracket-card relative bg-[#080e09] p-8">
      <span aria-hidden className="ao-bracket left-0 top-0 border-l-2 border-t-2" style={{ borderColor: accent }} />
      <span aria-hidden className="ao-bracket right-0 top-0 border-r-2 border-t-2" style={{ borderColor: accent }} />
      <span aria-hidden className="ao-bracket bottom-0 left-0 border-b-2 border-l-2" style={{ borderColor: accent }} />
      <span aria-hidden className="ao-bracket bottom-0 right-0 border-b-2 border-r-2" style={{ borderColor: accent }} />
      {children}
    </div>
  );
}

function Ticker({ text }: { text: string }) {
  const repeated = Array(12).fill(text).join("  ·  ");
  return (
    <div aria-hidden className="overflow-hidden border-y border-[#2e4028] bg-[#101b11] py-4">
      <div className="ao-ticker flex gap-0 whitespace-nowrap">
        <span className="ao-poster pr-24 text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase tracking-widest text-[#2e4028]">
          {repeated}
          {"    "}
          {repeated}
        </span>
      </div>
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

const STATS = [
  { stat: "Engage", label: "Give your community more ways to get involved" },
  { stat: "Encourage", label: "Introduce brand-funded campaigns that reward audience" },
  { stat: "Connect", label: "Build deeper connections with your audience" },
];

const HERO_LINE = "ao-poster block font-black uppercase leading-[0.88] tracking-tighter text-[length:calc((min(clamp(72px,11vw,170px),var(--les-knee,9999px))_+_max(clamp(72px,11vw,170px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]";

function HeroSection() {
  return (
    <section
      className="relative w-full overflow-hidden bg-[#080e09]"
      style={{ minHeight: "min(92vh, calc(100vh - 76px))", marginTop: "33px", marginBottom: "33px" }}
    >
      {/* CSS stage visual — no photo */}
      <div aria-hidden className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[#080e09]" />
        {/* Scrolling dot grid */}
        <div
          className="ao-grid absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(circle, #2e4028 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        {/* Lime spotlight cone from top-centre */}
        <div
          className="ao-spotlight pointer-events-none absolute -top-40 left-1/2 h-[900px] w-[900px] -translate-x-1/2 rounded-full"
          style={{
            background:
              "conic-gradient(from 260deg at 50% 0%, transparent 0deg, #d4f040 18deg, #d4f040 22deg, transparent 40deg)",
            filter: "blur(60px)",
          }}
        />
        {/* Secondary softer fill — teal accent low-right */}
        <div
          className="pointer-events-none absolute bottom-0 right-1/4 h-[500px] w-[600px] opacity-30"
          style={{
            background: "radial-gradient(ellipse at bottom right, #55d7bd, transparent 70%)",
            filter: "blur(80px)",
          }}
        />
        {/* Horizontal scan lines for texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, #f2efe4 0px, #f2efe4 1px, transparent 1px, transparent 4px)",
          }}
        />
        {/* Hard vignette edges */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#080e09] via-transparent to-[#080e09]/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080e09]/70 via-transparent to-[#080e09]/40" />
      </div>

      {/* Rotated side label — left edge */}
      <div aria-hidden className="ao-side-label absolute left-0 top-1/2 z-20 hidden items-center gap-3 lg:flex">
        <div className="h-16 w-px bg-[#2e4028]" />
        <span
          className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold uppercase text-[#d4f040]"
          style={{ letterSpacing: "3px", marginTop: "23px", marginBottom: "-13px" }}
        >
          <strong>Artists &amp; Organisers</strong>
        </span>
      </div>

      {/* Main content — anchored to bottom */}
      <div className="relative z-10 flex h-full flex-col justify-end px-12 pb-0 lg:px-24" style={{ minHeight: "min(92vh, calc(100vh - 76px))" }}>
        {/* Top-right badge */}
        <div className="mb-6 flex items-center gap-3 pt-8 sm:absolute sm:right-10 sm:top-8 sm:mb-0 sm:pt-0 lg:right-20">
          <div aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#d4f040] motion-safe:animate-pulse" />
          <span className="ao-wordmark text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase text-[#d4f040]">Live En Synergy</span>
        </div>

        {/* Hero headline — massive, bottom-anchored */}
        <h1 className="mb-8 flex flex-col gap-0">
          <span className={`${HERO_LINE} text-[#f2efe4]`}>Create</span>
          <span className={`${HERO_LINE} ao-outline-text`}>More</span>
          <span className={`${HERO_LINE} text-[#f2efe4]`}>Value.</span>
        </h1>

        {/* Horizontal rule */}
        <div aria-hidden className="mb-8 h-px w-full bg-[#f2efe4]/20" />

        {/* Bottom bar: sub-headline + body + CTA */}
        <div className="grid grid-cols-1 gap-8 pb-12 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-5">
            <p className="ao-poster text-[length:calc((min(clamp(20px,2vw,28px),var(--les-knee,9999px))_+_max(clamp(20px,2vw,28px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase not-italic leading-tight tracking-[0] text-[#f2efe4]">
              You Bring People Together.
              <span className="block text-[#d4f040]">We Help You Create More Value.</span>
            </p>
          </div>
          <div className="flex flex-col gap-4 lg:col-span-4">
            <p
              className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal -my-1 leading-[1.6] text-[#a7b2a2] lg:-mx-6"
            >
              Share brand campaigns with your community, giving audience opportunity to earn ticket discounts for taking
              part. More engagement, a stronger connection and more reasons to be part of the live experience.
            </p>
          </div>
          <div className="flex flex-col justify-end gap-4 lg:col-span-3">
            <PrimaryLink href={SIGN_UP} label="Become an Event Partner →" className="w-full justify-center text-center" />
            {/* The design keeps an empty caption paragraph here (zero height, 4px margins). */}
            <span aria-hidden className="block" style={{ margin: "4px -22px" }} />
          </div>
        </div>

        {/* Stats strip — lime background anchored to very bottom */}
        <div className="-mx-12 grid grid-cols-1 bg-[#d4f040] sm:grid-cols-3 lg:-mx-24">
          {STATS.map(({ stat, label }, i) => (
            <div
              key={stat}
              className="ao-stat-card group relative flex flex-col gap-4 px-8 py-2 transition-colors duration-300 hover:bg-[#101b11] max-sm:px-4 lg:px-12"
            >
              <span aria-hidden className="ao-stat-line" />
              <span className="ao-poster text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#080e09] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:text-[#d4f040]">
                {stat}
              </span>
              <span className="pt-[2px] text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal uppercase tracking-wide text-[#344019] max-sm:whitespace-nowrap max-sm:text-[length:min(2.7vw,11.2px)] max-sm:tracking-normal transition-colors duration-300 group-hover:text-[#f2efe4]">
                {label}
              </span>
              {/* Stacked on phones every line gets its star; side by side they only sit between the columns. */}
              <span
                aria-hidden
                className={`ao-stat-star absolute right-4 top-[34px] z-10 sm:-right-[10px] ${i === STATS.length - 1 ? "sm:hidden" : ""}`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Community ───────────────────────────────────────────────────────────────

function CommunitySection() {
  return (
    <section className="relative w-full overflow-hidden bg-[#101b11] px-10 py-24 lg:px-20">
      {/* Giant decorative text */}
      <div
        aria-hidden
        className="ao-poster pointer-events-none absolute right-0 top-0 select-none text-[length:calc((min(clamp(80px,12vw,180px),var(--les-knee,9999px))_+_max(clamp(80px,12vw,180px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-none text-[#080e09]"
      >
        COMMUNITY
      </div>

      <div className="relative z-10 grid grid-cols-12 items-start gap-y-8 lg:gap-x-8">
        <div className="col-span-12 flex flex-col gap-4 lg:col-span-5">
          <SectionLabel className="lg:whitespace-nowrap">Your Community. More Opportunities.</SectionLabel>
          <div aria-hidden className="h-px w-full bg-[#2e4028]" />
          <h2 className="ao-poster text-[length:calc((min(clamp(40px,5vw,68px),var(--les-knee,9999px))_+_max(clamp(40px,5vw,68px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#f2efe4]">
            Give your audience another reason to get <span className="text-[#d4f040]">involved.</span>
          </h2>
        </div>

        <div className="col-span-12 flex flex-col gap-8 pt-0 lg:col-span-7 lg:pt-14">
          <p className="text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#f2efe4]">
            From sharing a campaign with your followers to helping fans access incentives or ticket discount, partnering
            with Live En Synergy creates another way to connect with your community.
          </p>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <BracketCard accent="#d4f040">
              <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">
                We bring together brand research objectives, audience participation and event ticket incentives to create
                value around live experiences.
              </p>
            </BracketCard>
            <BracketCard accent="#55d7bd">
              <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">
                You work with Live En Synergy to agree the campaign arrangements for your event. We manage the research
                and coordinate the campaign with the brand.
              </p>
            </BracketCard>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Benefits ─────────────────────────────────────────────────────────────────

const BENEFITS = [
  {
    num: "01",
    title: "Engage your community",
    body: "Give your followers another way to participate in activity connected to your event and share their opinions.",
    accent: "#55d7bd",
  },
  {
    num: "02",
    title: "Offer a tangible benefit",
    body: "Give audience access to incentives or ticket discount through a brand-funded campaigns. We cover costs of ticket incentives!",
    accent: "#d4f040",
  },
  {
    num: "03",
    title: "Supporting tickets",
    body: "A ticket incentive can give interested audience members an additional reason to book and attend your event.",
    accent: "#55d7bd",
  },
  {
    num: "04",
    title: "be part of a managed campaign",
    body: "Live En Synergy handles survey design, the research experience and brand reporting, with your role and promotional commitments agreed before launch.",
    accent: "#d4f040",
  },
  {
    num: "05",
    title: "Create value around your event",
    body: "Bring together audience engagement and ticket incentives through an agreed campaign, offering more value to your audiences.",
    accent: "#55d7bd",
  },
];

/** Label + short rule + heading block shared by most sections. */
function SectionHead({ label, children, className = "mb-14" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <SectionLabel>{label}</SectionLabel>
      <div aria-hidden className="h-px w-40 bg-[#2e4028]" />
      {children}
    </div>
  );
}

function BenefitsSection() {
  return (
    <section className="w-full bg-[#080e09] px-10 py-24 lg:px-20 lg:py-16">
      <SectionHead label="Why Partner With Live En Synergy?" className="mb-14 lg:mb-10">
        <h2 className="ao-poster max-w-3xl text-[length:calc((min(52px,var(--les-knee,9999px))_+_max(52px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#f2efe4]">
          Create more opportunities around the <span className="text-[#d4f040]">experience you are building</span>.
        </h2>
      </SectionHead>

      {/* 6-col grid: top row 3×(span-2), bottom row 2×(span-3) — all cells fill equally */}
      <div className="grid grid-cols-1 gap-px bg-[#2e4028] lg:grid-cols-6">
        {BENEFITS.map((b, i) => (
          <div
            key={b.num}
            className={`group relative flex flex-col gap-5 overflow-hidden bg-[#080e09] p-8 transition-colors lg:gap-4 hover:bg-[#101b11] ${
              i < 3 ? "lg:col-span-2" : "lg:col-span-3"
            }`}
          >
            {/* Accent top bar slides in on hover */}
            <div
              aria-hidden
              className="absolute left-0 top-0 h-[3px] w-0 transition-all duration-500 group-hover:w-full"
              style={{ background: b.accent }}
            />
            {/* Number pill */}
            <div className="flex items-center gap-3">
              <span
                className="ao-poster border px-3 py-1 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black tracking-widest"
                style={{ color: b.accent, borderColor: b.accent }}
              >
                {b.num}
              </span>
            </div>
            <h3 className="ao-poster text-[length:calc((min(clamp(22px,2.2vw,30px),var(--les-knee,9999px))_+_max(clamp(22px,2.2vw,30px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-tight text-[#f2efe4]">
              {b.title}
            </h3>
            <p className="flex-1 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">{b.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── How It Works ──────────────────────────────────────────────────────────────

const STEPS = [
  {
    num: "01",
    title: "Tell us about your event",
    body: "Create your artist or organiser profile and tell us about your event and audience.",
  },
  {
    num: "02",
    title: "Get matched and agree a suitable campaign",
    body: "Live En Synergy identifies research campaigns that could be relevant to your audience.",
  },
  {
    num: "03",
    title: "Arrange the incentive",
    body: "We work with you to setup incentives or ticket discount codes for the participating event.",
  },
  {
    num: "04",
    title: "Share with your audience",
    body: "Post the campaign through your social channels and event communities..",
  },
  {
    num: "05",
    title: "Audiences take part, Tickets move",
    body: "Audiences and eligible fans earn incentives or ticket discounts, giving them more reasons to attend.",
  },
];

function HowItWorksSection() {
  return (
    // At lg the heading (with the CTA) sits beside the steps so all five fit on one screen.
    <section className="w-full overflow-hidden bg-[#101b11] px-10 py-24 lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-12 lg:px-20 lg:py-14">
      <div className="mb-16 flex flex-col gap-10 lg:col-span-4 lg:mb-0">
        <SectionHead label="How It Works" className="">
          <h2 className="ao-poster text-[length:calc((min(clamp(40px,5vw,68px),var(--les-knee,9999px))_+_max(clamp(40px,5vw,68px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#f2efe4]">
            YOUR PATH TO
            <span className="block text-[#d4f040]">PARTNERSHIP.</span>
          </h2>
        </SectionHead>
        <PrimaryLink href="/contact" label="Discuss Your Event →" className="hidden w-fit lg:inline-flex" />
      </div>

      {/* Timeline layout; the vertical connector line is the list's ::before. */}
      <ol className="relative flex flex-col gap-0 before:absolute before:bottom-0 before:left-[20px] before:top-0 before:w-px before:bg-[#2e4028] before:content-[''] lg:col-span-8">
        {STEPS.map((s, i) => (
          <li key={s.num} className="relative flex gap-8 pb-0 lg:gap-10">
            {/* Badge column */}
            <div className="z-10 flex shrink-0 flex-col items-center pt-8 lg:pt-5">
              <div
                aria-hidden
                className="ao-poster flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#d4f040] bg-[#101b11] text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black text-[#d4f040]"
              >
                {i + 1}
              </div>
            </div>

            {/* Card */}
            {/* The design also puts mb-0 on the last card, but its mb-6 wins, so every card keeps 24px. */}
            <div className="group relative mb-6 flex-1 overflow-hidden lg:mb-3">
              {/* Large ghost number behind card */}
              <div
                aria-hidden
                className="ao-poster pointer-events-none absolute -right-4 -top-2 select-none text-[length:calc((min(clamp(80px,10vw,140px),var(--les-knee,9999px))_+_max(clamp(80px,10vw,140px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#2e4028]/40"
              >
                {s.num}
              </div>

              <div className="relative flex flex-col items-start gap-6 border border-[#2e4028] bg-[#080e09] p-7 transition-colors group-hover:border-[#d4f040]/40 lg:flex-row lg:items-center lg:gap-8 lg:px-8 lg:py-4">
                {/* Step label */}
                <div className="flex shrink-0 flex-col gap-1 lg:w-12">
                  <span className="text-[length:calc((min(10px,var(--les-knee,9999px))_+_max(10px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal uppercase tracking-[0.25em] text-[#d4f040]">Step</span>
                  <span className="ao-poster text-[length:calc((min(40px,var(--les-knee,9999px))_+_max(40px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#d4f040]">{s.num}</span>
                </div>

                <div className="flex flex-1 flex-col gap-3 lg:gap-1">
                  <h3 className="ao-poster text-[length:calc((min(clamp(22px,2.5vw,32px),var(--les-knee,9999px))_+_max(clamp(22px,2.5vw,32px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight text-[#f2efe4]">
                    {s.title}
                  </h3>
                  <p className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">{s.body}</p>
                </div>

                {/* Hover accent arrow */}
                <div aria-hidden className="hidden shrink-0 items-center self-center lg:flex">
                  <span className="ao-poster text-[length:calc((min(32px,var(--les-knee,9999px))_+_max(32px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black text-[#2e4028] transition-colors group-hover:text-[#d4f040]">
                    →
                  </span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="pt-12 lg:hidden">
        <PrimaryLink href="/contact" label="Discuss Your Event →" />
      </div>
    </section>
  );
}

// ─── Working Together ──────────────────────────────────────────────────────────

const LES_ITEMS = [
  "The brand's campaign brief",
  "Survey design, hosting and online research experience.",
  "Audience participation and discount-code allocation under the campaign terms.",
  "Campaign insights and reporting to the brand.",
  "Coordination of any agreed check-in or post-event research.",
];
const PARTNER_ITEMS = [
  "Accurate event information",
  "The agreed campaign promotion through their available channels.",
  "Coordination with their ticketing provider to configure and accept the discount codes.",
  "Event updates that could affect the campaign or participants.",
  "Any event-day cooperation agreed as part of the campaign.",
];

function ArrowItems({ items, accent }: { items: string[]; accent: string }) {
  return (
    <ul className="contents">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-4 border-t border-[#2e4028] pt-5">
          <span aria-hidden className="mt-1 shrink-0" style={{ color: accent, fontFamily: SYSTEM_SANS }}>
            →
          </span>
          <p className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#f2efe4]">{item}</p>
        </li>
      ))}
    </ul>
  );
}

function WorkingTogetherSection() {
  return (
    <section className="w-full bg-[#080e09] px-10 py-24 lg:px-20 lg:py-16">
      <SectionHead label="Working Together" className="mb-14 lg:mb-10">
        <h2 className="ao-poster max-w-3xl text-[length:calc((min(52px,var(--les-knee,9999px))_+_max(52px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#f2efe4]">
          Working in <span className="text-[#d4f040]">Synergy</span>.
        </h2>
      </SectionHead>

      <div className="grid grid-cols-1 gap-0 border border-[#2e4028] lg:grid-cols-2">
        {/* LES column */}
        <div className="flex flex-col gap-5 border-b border-[#2e4028] p-10 lg:border-b-0 lg:border-r lg:p-8">
          <div className="mb-2 flex items-center gap-3">
            <div aria-hidden className="h-2 w-2 rounded-full bg-[#d4f040]" />
            <h3 className="ao-poster text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-tight text-[#d4f040]">
              Live En Synergy manages:
            </h3>
          </div>
          <ArrowItems items={LES_ITEMS} accent="#d4f040" />
        </div>

        {/* Partner column */}
        <div className="flex flex-col gap-5 p-10 lg:p-8">
          <div className="mb-2 flex items-center gap-3">
            <div aria-hidden className="h-2 w-2 rounded-full bg-[#55d7bd]" />
            <h3 className="ao-poster text-[length:calc((min(24px,var(--les-knee,9999px))_+_max(24px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-tight text-[#55d7bd]">
              Artists &amp; organisers provide:
            </h3>
          </div>
          <ArrowItems items={PARTNER_ITEMS} accent="#55d7bd" />
        </div>
      </div>
    </section>
  );
}

// ─── Ticket Discounts ──────────────────────────────────────────────────────────

const CONFIRM_ITEMS = [
  "Which event and ticket types qualify.",
  "The discount value and available code allocation.",
  "When codes can be issued and redeemed.",
  "Any ticket availability restrictions.",
  "How the codes will be configured on your partner's ticketing platform.",
];

function TicketDiscountsSection() {
  return (
    <section className="relative w-full overflow-hidden bg-[#d4f040]">
      {/* Big decorative background text */}
      <div aria-hidden className="pointer-events-none absolute inset-0 flex select-none items-center overflow-hidden">
        <span className="ao-poster whitespace-nowrap text-[length:calc((min(clamp(100px,16vw,260px),var(--les-knee,9999px))_+_max(clamp(100px,16vw,260px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-none text-[#c8e830]">
          TICKET TICKET TICKET
        </span>
      </div>

      <div className="relative z-10 grid grid-cols-1 gap-0 px-10 py-24 lg:grid-cols-2 lg:px-20">
        {/* Left */}
        <div className="flex flex-col gap-6 pr-0 lg:pr-16">
          <p className="text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal uppercase tracking-[0.2em] text-[#080e09]">
            Ticket Discounts, Clearly Arranged
          </p>
          <div aria-hidden className="h-px w-40 bg-[#080e09]/20" />
          <h2 className="ao-poster text-[length:calc((min(clamp(40px,5vw,72px),var(--les-knee,9999px))_+_max(clamp(40px,5vw,72px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#080e09]">
            A participant benefit connected to your event.
          </h2>
          {/* Empty paragraph in the design: zero height, but it still takes a flex gap. */}
          <div aria-hidden />
        </div>

        {/* Right: dark card */}
        <div className="flex flex-col gap-5 bg-[#080e09] p-10">
          <h3 className="ao-poster mb-2 text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-tight text-[#d4f040]">
            We work with you to confirm:
          </h3>
          <ol className="contents">
            {CONFIRM_ITEMS.map((item, i) => (
              <li key={item} className="flex items-start gap-4 border-t border-[#2e4028] pt-5">
                <span aria-hidden className="ao-poster mt-0.5 shrink-0 text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#d4f040]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#f2efe4]">{item}</p>
              </li>
            ))}
          </ol>
          {/* Empty closing paragraph in the design: a top rule and 20px padding. */}
          <div aria-hidden className="border-t border-[#2e4028] pt-5" />
        </div>
      </div>
    </section>
  );
}

// ─── Three Sides ──────────────────────────────────────────────────────────────

const SIDES = [
  {
    label: "Brands",
    title: "Brands gain reach and insight.",
    body: "They connect with relevant audiences through structured research and receive survey responses and campaign reporting.",
    accent: "#2DD4BF",
  },
  {
    label: "Artists",
    title: "Artists & Organisers gain engagement.",
    body: "They create additional opportunities to connect with their communities through campaigns and ticket incentives.",
    accent: "#FF3C5A",
  },
  {
    label: "Audiences",
    title: "Audiences gain a voice and a benefit.",
    body: "They share their opinions and receive ticket discounts for eligible participation.",
    accent: "#D4F040",
  },
];

function ThreeSidesSection() {
  return (
    <section className="w-full bg-[#080e09] px-10 py-24 lg:px-20">
      <SectionHead label="Three Sides. One Synergy.">
        <h2 className="ao-poster max-w-4xl text-[length:calc((min(44px,var(--les-knee,9999px))_+_max(44px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#f2efe4]">
          When brands, artists and audiences benefit, <span className="text-[#d4f040]">live events</span> benefit too.
        </h2>
      </SectionHead>

      <div className="grid grid-cols-1 gap-0 border-l border-t border-[#2e4028] lg:grid-cols-3">
        {SIDES.map((c) => (
          <div
            key={c.label}
            className="group relative flex cursor-default flex-col gap-5 overflow-hidden border-b border-r border-[#2e4028] p-10 transition-colors hover:bg-[#101b11]"
          >
            {/* Accent bar */}
            <div
              aria-hidden
              className="absolute left-0 top-0 h-1 w-0 transition-all duration-500 group-hover:w-full"
              style={{ background: c.accent }}
            />
            <span className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold uppercase tracking-[0.2em]" style={{ color: c.accent }}>
              {c.label}
            </span>
            <h3 className="ao-poster text-[length:calc((min(22px,var(--les-knee,9999px))_+_max(22px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight" style={{ color: c.accent }}>
              {c.title}
            </h3>
            <p className="text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">{c.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-14 flex flex-col gap-3">
        <p className="text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal text-[#d4f040]">That&apos;s the synergy.</p>
      </div>

      <Ticker text="Brands · Artists · Audiences · Live Events · One Synergy" />
    </section>
  );
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────

const FAQS: ArtistsFaqItem[] = [
  {
    q: "Do I need to find a brand myself?",
    a: "Not at all! You can simply approach Live En Synergy with details about your event and audience, and we can explore suitable brand opportunities and manage the brand relationship on your behalf. If you already have a potential brand partner in mind, or know a brand that may be interested in supporting your event, we’re equally happy to work with you to coordinate the campaign. All campaigns are subject to suitability and agreement between the relevant parties.",
  },
  {
    q: "Am I entering a direct sponsorship agreement with the brand?",
    a: "No. Under our standard model, your partnership is with Live En Synergy. We manage the campaign and all arrangements with the brand separately, while working directly with you to agree your event’s role and participation. This keeps the process straightforward, with clear arrangements for everyone involved.",
  },
  {
    q: "Who manages the survey?",
    a: "Live En Synergy manages and hosts the survey on our platform. We work closely with you to coordinate the campaign details, streamline the process and arrange the necessary event and ticketing details to ensure a smooth experience.",
  },
  {
    q: "Can we use our existing ticketing platform?",
    a: "Absolutely! We’re happy to work with your existing ticketing platform. We’ll discuss your current setup with you and make sure it can support the agreed discount-code arrangements before confirming the campaign.",
  },
  {
    q: "Will my event receive a direct payment?",
    a: "Every campaign is different, and the financial arrangements will depend on the agreed campaign structure. Where applicable, payments for ticket incentives or other agreed arrangements will be discussed with you in advance, so you know exactly what to expect before confirming your participation.",
  },
  {
    q: "Are ticket sales or attendance guaranteed?",
    a: "While our campaigns are designed to encourage audience engagement, create added value and give fans more reasons to attend, we cannot guarantee ticket sales or event attendance. Our aim is to help you build interest in your event and create additional opportunities to connect with your audience.",
  },
];

function FAQSection() {
  return (
    <section className="w-full bg-[#101b11] px-10 py-24 lg:px-20 lg:py-20">
      <SectionHead label="Your Questions, Answered" className="mb-14 lg:mb-10">
        <h2 className="ao-poster max-w-3xl text-[length:calc((min(52px,var(--les-knee,9999px))_+_max(52px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#f2efe4]">
          Before We Get <span className="text-[#d4f040]">Started</span>.
        </h2>
      </SectionHead>
      <ArtistsFaq faqs={FAQS} />
    </section>
  );
}

// ─── CTA ──────────────────────────────────────────────────────────────────────

function CTASection() {
  return (
    <section className="relative w-full overflow-hidden bg-[#d4f040] px-10 py-24 lg:px-20">
      {/* Ghost text backdrop */}
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-0 select-none">
        <span className="ao-poster block text-[length:calc((min(clamp(80px,14vw,220px),var(--les-knee,9999px))_+_max(clamp(80px,14vw,220px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-none text-[#c8e830]">
          PARTNER
        </span>
      </div>

      <div className="relative z-10 flex max-w-4xl flex-col gap-7">
        <SectionLabel className="text-[#080e09]!">Become an Event Partner</SectionLabel>
        <div aria-hidden className="h-px w-40 bg-[#080e09]/20" />
        <h2 className="ao-poster text-[length:calc((min(clamp(48px,6vw,88px),var(--les-knee,9999px))_+_max(clamp(48px,6vw,88px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black uppercase leading-[1.0] text-[#080e09]">
          Tell us what you&apos;re bringing to the stage.
        </h2>
        <p className="max-w-xl text-[length:calc((min(18px,var(--les-knee,9999px))_+_max(18px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#080e09]/70">
          Set-up your Artist / Event Organiser profile. Share your event plans, audience and ticketing details. We&apos;ll
          review whether there is a suitable opportunity and discuss next steps.
        </p>
        <div className="flex flex-col gap-3">
          <SecondaryLink href={SIGN_UP} label="Become an Event Partner →" className="w-fit" />
        </div>
      </div>
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ArtistsPage() {
  return (
    <div className="les-design ao-page flex w-full flex-col items-start overflow-x-hidden bg-[#080e09]">
      <HeroSection />
      <CommunitySection />
      <BenefitsSection />
      <HowItWorksSection />
      <WorkingTogetherSection />
      <TicketDiscountsSection />
      <ThreeSidesSection />
      <FAQSection />
      <CTASection />
    </div>
  );
}
