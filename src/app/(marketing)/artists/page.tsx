import Link from "next/link";
import { ArtistsFaq, type ArtistsFaqItem } from "./ArtistsFaq";
import "./artists.css";
import { pageMetadata } from "@/lib/seo";

/**
 * Artists & Organisers landing page (/artists), ported from the Figma Make
 * design "Artist & Organisers Page". Artists and event organisers share one
 * account type (`artist`), so every sign-up CTA goes to ?role=artist. The
 * public profile route artists/[id] is a sibling and unrelated.
 *
 * Border colours other than the default line colour are set inline or in
 * artists.css (unlayered) because globals.css's `.les-site *` border rule
 * beats Tailwind border-colour utilities.
 */

export const metadata = pageMetadata({
  path: "/artists",
  title: "Artist & Event Organiser Partnerships | Live En Synergy",
  description:
    "Partner with Live En Synergy to bring brand-funded audience engagement campaigns and event incentives to your live events and audiences.",
});

const SIGN_UP = "/auth/sign-up?role=artist";

const LIME = "var(--color-les-lime)";
const TEAL = "var(--color-les-teal)";
const INK = "var(--color-les-ink)";

const container = "mx-auto w-full max-w-[1200px]";
const sectionPad = "px-5 md:px-10 lg:px-20";

// ─── Shared primitives ───────────────────────────────────────────────────────

function PrimaryLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} className={`ao-btn ao-btn-primary ${className}`}>
      {label}
    </Link>
  );
}

function SectionLabel({
  children,
  className = "",
  color = LIME,
}: {
  children: React.ReactNode;
  className?: string;
  color?: string;
}) {
  return (
    <p
      className={`text-[13px] uppercase ${className}`}
      style={{ letterSpacing: "3.84px", fontWeight: 900, color }}
    >
      {children}
    </p>
  );
}

function BracketCard({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <div className="ao-bracket-card relative bg-[var(--color-les-ink)] p-8">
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
    <div
      aria-hidden
      className="overflow-hidden border-y bg-[var(--color-les-panel)] py-4"
      style={{ borderColor: "var(--color-les-line)" }}
    >
      {/* les-marquee-track slides by half its width and stops for reduced motion. */}
      <div className="les-marquee-track flex whitespace-nowrap">
        {[0, 1].map((k) => (
          <span
            key={k}
            className="ao-poster whitespace-pre pr-24 text-[20px] font-black uppercase tracking-widest text-[var(--color-les-line)]"
          >
            {repeated}
          </span>
        ))}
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

function HeroSection() {
  return (
    <section className="relative my-[33px] w-full overflow-hidden bg-[var(--color-les-ink)]">
      {/* CSS stage visual */}
      <div aria-hidden className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[var(--color-les-ink)]" />
        {/* Scrolling dot grid (starts 64px above so the scroll never shows a gap) */}
        <div
          className="ao-grid absolute inset-x-0 -top-16 bottom-0 opacity-20"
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
        {/* Teal accent low-right */}
        <div
          className="pointer-events-none absolute bottom-0 right-1/4 h-[500px] w-[600px] opacity-30"
          style={{
            background: "radial-gradient(ellipse at bottom right, #55d7bd, transparent 70%)",
            filter: "blur(80px)",
          }}
        />
        {/* Scan lines */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, #f2efe4 0px, #f2efe4 1px, transparent 1px, transparent 4px)",
          }}
        />
        {/* Vignettes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-les-ink)] via-transparent to-[var(--color-les-ink)]/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-les-ink)]/70 via-transparent to-[var(--color-les-ink)]/40" />
      </div>

      {/* Rotated side label — left edge */}
      <div aria-hidden className="ao-side-label absolute left-0 top-1/2 z-20 hidden items-center gap-3 lg:flex">
        <div className="h-16 w-px bg-[var(--color-les-line)]" />
        <span className="mb-[-13px] mt-[23px] text-[16px] font-bold uppercase tracking-[3px] text-[var(--color-les-lime)]">
          Artists &amp; Organisers
        </span>
      </div>

      <div className="relative z-10 flex min-h-[92vh] flex-col justify-end">
        {/* Top-right badge */}
        <div className="absolute right-5 top-8 flex items-center gap-3 md:right-10 lg:right-20">
          <div aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--color-les-lime)] motion-safe:animate-pulse" />
          <span className="font-wordmark text-[16px] uppercase tracking-[0.2em] text-[var(--color-les-lime)]">
            Live En Synergy
          </span>
        </div>

        <div className="px-5 md:px-12 lg:px-24">
          <div className={`${container} pt-24`}>
            <h1
              className="mb-8 flex flex-col uppercase leading-[0.88] text-[var(--color-les-cream)]"
              style={{ fontSize: "clamp(72px, 11vw, 170px)", letterSpacing: "-0.05em" }}
            >
              <span>Create</span>
              <span className="ao-outline-text">More</span>
              <span>Value.</span>
            </h1>

            <div aria-hidden className="mb-8 h-px w-full bg-[var(--color-les-cream)]/20" />

            <div className="grid grid-cols-1 gap-8 pb-12 lg:grid-cols-12">
              <div className="flex flex-col gap-3 lg:col-span-5">
                <p className="ao-poster text-[clamp(20px,2vw,28px)] font-bold uppercase leading-tight text-[var(--color-les-cream)]">
                  You Bring People Together.
                  <span className="block text-[var(--color-les-lime)]">We Help You Create More Value.</span>
                </p>
              </div>
              <div className="flex flex-col gap-4 lg:col-span-4">
                <p className="text-[16px] leading-[1.6] text-[var(--color-les-muted)] lg:-mx-6 lg:-my-1">
                  Share brand campaigns with your community, giving audience opportunity to earn ticket discounts for
                  taking part. More engagement, a stronger connection and more reasons to be part of the live
                  experience.
                </p>
              </div>
              <div className="flex flex-col justify-end gap-4 lg:col-span-3">
                <PrimaryLink href={SIGN_UP} label="Become an Event Partner →" className="w-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Stats strip — lime, full bleed, anchored to the bottom */}
        <div className="grid grid-cols-1 bg-[var(--color-les-lime)] sm:grid-cols-3">
          {STATS.map(({ stat, label }, i) => (
            <div
              key={stat}
              className="ao-stat-card group relative flex flex-col gap-4 px-8 py-2 transition-colors duration-300 hover:bg-[var(--color-les-panel)] lg:px-12"
            >
              <span aria-hidden className="ao-stat-line" />
              <span className="ao-poster text-[28px] font-black leading-none text-[var(--color-les-ink)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:text-[var(--color-les-lime)]">
                {stat}
              </span>
              <span className="pt-[2px] text-[14px] uppercase tracking-wide text-[#344019] transition-colors duration-300 group-hover:text-[var(--color-les-cream)]">
                {label}
              </span>
              {i < 2 && (
                <span aria-hidden className="ao-stat-star absolute right-6 top-[34px] z-10 sm:-right-[10px]" />
              )}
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
    <section className={`relative w-full overflow-hidden bg-[var(--color-les-panel)] py-24 ${sectionPad}`}>
      <div
        aria-hidden
        className="ao-poster pointer-events-none absolute right-0 top-0 select-none font-black uppercase leading-none text-[var(--color-les-ink)]"
        style={{ fontSize: "clamp(80px, 12vw, 180px)" }}
      >
        COMMUNITY
      </div>

      <div className={`${container} relative z-10 grid grid-cols-12 items-start gap-8`}>
        <div className="col-span-12 flex flex-col gap-4 lg:col-span-5">
          <SectionLabel className="md:whitespace-nowrap">Your Community. More Opportunities.</SectionLabel>
          <div aria-hidden className="h-px w-full bg-[var(--color-les-line)]" />
          <h2 className="ao-poster text-[clamp(40px,5vw,68px)] font-black uppercase leading-[1.0] text-[var(--color-les-cream)]">
            Give your audience another reason to get{" "}
            <span className="text-[var(--color-les-lime)]">involved.</span>
          </h2>
        </div>

        <div className="col-span-12 flex flex-col gap-8 lg:col-span-7 lg:pt-14">
          <p className="text-[18px] leading-[1.6] text-[var(--color-les-cream)] md:text-[20px]">
            From sharing a campaign with your followers to helping fans access incentives or ticket discount,
            partnering with Live En Synergy creates another way to connect with your community.
          </p>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <BracketCard accent={LIME}>
              <p className="text-[15px] leading-[1.6] text-[var(--color-les-muted)]">
                We bring together brand research objectives, audience participation and event ticket incentives to
                create value around live experiences.
              </p>
            </BracketCard>
            <BracketCard accent={TEAL}>
              <p className="text-[15px] leading-[1.6] text-[var(--color-les-muted)]">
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
    accent: TEAL,
  },
  {
    num: "02",
    title: "Offer a tangible benefit",
    body: "Give audience access to incentives or ticket discount through a brand-funded campaigns. We cover costs of ticket incentives!",
    accent: LIME,
  },
  {
    num: "03",
    title: "Supporting tickets",
    body: "A ticket incentive can give interested audience members an additional reason to book and attend your event.",
    accent: TEAL,
  },
  {
    num: "04",
    title: "be part of a managed campaign",
    body: "Live En Synergy handles survey design, the research experience and brand reporting, with your role and promotional commitments agreed before launch.",
    accent: LIME,
  },
  {
    num: "05",
    title: "Create value around your event",
    body: "Bring together audience engagement and ticket incentives through an agreed campaign, offering more value to your audiences.",
    accent: TEAL,
  },
];

function BenefitsSection() {
  return (
    <section className={`w-full bg-[var(--color-les-ink)] py-24 ${sectionPad}`}>
      <div className={container}>
        <div className="mb-14 flex flex-col gap-3">
          <SectionLabel>Why Partner With Live En Synergy?</SectionLabel>
          <div aria-hidden className="h-px w-40 bg-[var(--color-les-line)]" />
          <h2 className="ao-poster max-w-3xl text-[clamp(36px,5vw,52px)] font-black uppercase leading-[1.0] text-[var(--color-les-cream)]">
            Create more opportunities around the{" "}
            <span className="text-[var(--color-les-lime)]">experience you are building</span>.
          </h2>
        </div>

        {/* 6-col grid: top row 3×(span-2), bottom row 2×(span-3) */}
        <div className="grid grid-cols-1 gap-px bg-[var(--color-les-line)] lg:grid-cols-6">
          {BENEFITS.map((b, i) => (
            <div
              key={b.num}
              className={`group relative flex flex-col gap-5 overflow-hidden bg-[var(--color-les-ink)] p-8 transition-colors hover:bg-[var(--color-les-panel)] ${
                i < 3 ? "lg:col-span-2" : "lg:col-span-3"
              }`}
            >
              <div
                aria-hidden
                className="absolute left-0 top-0 h-[3px] w-0 transition-all duration-500 group-hover:w-full motion-reduce:transition-none"
                style={{ background: b.accent }}
              />
              <div className="flex items-center gap-3">
                <span
                  className="ao-poster border px-3 py-1 text-[13px] font-black tracking-widest"
                  style={{ color: b.accent, borderColor: b.accent }}
                >
                  {b.num}
                </span>
              </div>
              <h3 className="ao-poster text-[clamp(22px,2.2vw,30px)] font-black uppercase leading-tight text-[var(--color-les-cream)]">
                {b.title}
              </h3>
              <p className="flex-1 text-[15px] leading-[1.6] text-[var(--color-les-muted)]">{b.body}</p>
            </div>
          ))}
        </div>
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
    <section className={`w-full overflow-hidden bg-[var(--color-les-panel)] py-24 ${sectionPad}`}>
      <div className={container}>
        <div className="mb-16 flex flex-col gap-3">
          <SectionLabel>How It Works</SectionLabel>
          <div aria-hidden className="h-px w-40 bg-[var(--color-les-line)]" />
          <h2 className="ao-poster text-[clamp(40px,5vw,68px)] font-black uppercase leading-[1.0] text-[var(--color-les-cream)]">
            YOUR PATH TO
            <span className="block text-[var(--color-les-lime)]">PARTNERSHIP.</span>
          </h2>
        </div>

        {/* Timeline */}
        <ol className="relative flex flex-col">
          <div aria-hidden className="absolute bottom-0 left-5 top-0 w-px bg-[var(--color-les-line)]" />
          {STEPS.map((s, i) => (
            <li key={s.num} className="ao-step group relative flex gap-4 md:gap-8 lg:gap-16">
              <div className="z-10 flex shrink-0 flex-col items-center pt-8">
                <div
                  aria-hidden
                  className="ao-poster flex h-10 w-10 items-center justify-center rounded-full border-2 bg-[var(--color-les-panel)] text-[14px] font-black"
                  style={{ borderColor: LIME, color: LIME }}
                >
                  {i + 1}
                </div>
              </div>

              <div className={`relative flex-1 overflow-hidden ${i === STEPS.length - 1 ? "mb-0" : "mb-6"}`}>
                <div
                  aria-hidden
                  className="ao-poster pointer-events-none absolute -right-4 -top-2 select-none font-black leading-none text-[var(--color-les-line)]/40"
                  style={{ fontSize: "clamp(80px, 10vw, 140px)" }}
                >
                  {s.num}
                </div>

                <div className="ao-step-card relative flex flex-col items-start gap-6 border bg-[var(--color-les-ink)] p-7 lg:flex-row lg:gap-12 lg:p-10">
                  <div className="flex shrink-0 flex-col gap-1 lg:w-12">
                    <span className="text-[10px] uppercase tracking-[0.25em] text-[var(--color-les-lime)]">Step</span>
                    <span className="ao-poster text-[40px] font-black leading-none text-[var(--color-les-lime)]">
                      {s.num}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-3">
                    <h3 className="ao-poster text-[clamp(22px,2.5vw,32px)] font-black leading-tight text-[var(--color-les-cream)]">
                      {s.title}
                    </h3>
                    <p className="text-[16px] leading-[1.6] text-[var(--color-les-muted)]">{s.body}</p>
                  </div>
                  <div aria-hidden className="hidden shrink-0 items-center self-center lg:flex">
                    <span className="ao-poster text-[32px] font-black text-[var(--color-les-line)] transition-colors group-hover:text-[var(--color-les-lime)]">
                      →
                    </span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="pt-12">
          <PrimaryLink href="/contact" label="Discuss Your Event →" />
        </div>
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

function ArrowList({ items, accent }: { items: string[]; accent: string }) {
  return (
    <ul className="flex flex-col gap-5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-4 border-t pt-5">
          <span aria-hidden className="mt-1 shrink-0" style={{ color: accent }}>
            →
          </span>
          <p className="text-[16px] leading-[1.6] text-[var(--color-les-cream)]">{item}</p>
        </li>
      ))}
    </ul>
  );
}

function WorkingTogetherSection() {
  return (
    <section className={`w-full bg-[var(--color-les-ink)] py-24 ${sectionPad}`}>
      <div className={container}>
        <div className="mb-14 flex flex-col gap-3">
          <SectionLabel>Working Together</SectionLabel>
          <div aria-hidden className="h-px w-40 bg-[var(--color-les-line)]" />
          <h2 className="ao-poster max-w-3xl text-[clamp(36px,5vw,52px)] font-black uppercase leading-[1.0] text-[var(--color-les-cream)]">
            Working in <span className="text-[var(--color-les-lime)]">Synergy</span>.
          </h2>
        </div>

        <div className="grid grid-cols-1 border lg:grid-cols-2">
          <div className="flex flex-col gap-5 border-b p-6 md:p-10 lg:border-b-0 lg:border-r">
            <div className="mb-2 flex items-center gap-3">
              <div aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-les-lime)]" />
              <h3 className="ao-poster text-[28px] font-black uppercase leading-tight text-[var(--color-les-lime)]">
                Live En Synergy manages:
              </h3>
            </div>
            <ArrowList items={LES_ITEMS} accent={LIME} />
          </div>
          <div className="flex flex-col gap-5 p-6 md:p-10">
            <div className="mb-2 flex items-center gap-3">
              <div aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-les-teal)]" />
              <h3 className="ao-poster text-[24px] font-black uppercase leading-tight text-[var(--color-les-teal)]">
                Artists &amp; organisers provide:
              </h3>
            </div>
            <ArrowList items={PARTNER_ITEMS} accent={TEAL} />
          </div>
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
    <section className="relative w-full overflow-hidden bg-[var(--color-les-lime)]">
      <div aria-hidden className="pointer-events-none absolute inset-0 flex select-none items-center overflow-hidden">
        <span
          className="ao-poster whitespace-nowrap font-black uppercase leading-none text-[#c8e830]"
          style={{ fontSize: "clamp(100px, 16vw, 260px)" }}
        >
          TICKET TICKET TICKET
        </span>
      </div>

      <div className={`relative z-10 py-24 ${sectionPad}`}>
        <div className={`${container} grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-0`}>
          <div className="flex flex-col gap-6 lg:pr-16">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--color-les-ink)]">
              Ticket Discounts, Clearly Arranged
            </p>
            <div aria-hidden className="h-px w-40 bg-[var(--color-les-ink)]/20" />
            <h2 className="ao-poster text-[clamp(40px,5vw,72px)] font-black uppercase leading-[1.0] text-[var(--color-les-ink)]">
              A participant benefit connected to your event.
            </h2>
          </div>

          <div className="flex flex-col gap-5 bg-[var(--color-les-ink)] p-6 md:p-10">
            <h3 className="ao-poster mb-2 text-[28px] font-black uppercase leading-tight text-[var(--color-les-lime)]">
              We work with you to confirm:
            </h3>
            <ul className="flex flex-col gap-5">
              {CONFIRM_ITEMS.map((item, i) => (
                <li key={item} className="flex items-start gap-4 border-t pt-5">
                  <span
                    aria-hidden
                    className="ao-poster mt-0.5 shrink-0 text-[20px] font-black leading-none text-[var(--color-les-lime)]"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="text-[16px] leading-[1.6] text-[var(--color-les-cream)]">{item}</p>
                </li>
              ))}
            </ul>
          </div>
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
    accent: "var(--color-les-coral)",
  },
  {
    label: "Audiences",
    title: "Audiences gain a voice and a benefit.",
    body: "They share their opinions and receive ticket discounts for eligible participation.",
    accent: LIME,
  },
];

function ThreeSidesSection() {
  return (
    <section className={`w-full bg-[var(--color-les-ink)] py-24 ${sectionPad}`}>
      <div className={container}>
        <div className="mb-14 flex flex-col gap-3">
          <SectionLabel>Three Sides. One Synergy.</SectionLabel>
          <div aria-hidden className="h-px w-40 bg-[var(--color-les-line)]" />
          <h2 className="ao-poster max-w-4xl text-[clamp(32px,4.5vw,44px)] font-black uppercase leading-[1.0] text-[var(--color-les-cream)]">
            When brands, artists and audiences benefit, <span className="text-[var(--color-les-lime)]">live events</span>{" "}
            benefit too.
          </h2>
        </div>

        <div className="grid grid-cols-1 border-l border-t lg:grid-cols-3">
          {SIDES.map((c) => (
            <div
              key={c.label}
              className="group relative flex flex-col gap-5 overflow-hidden border-b border-r p-6 transition-colors hover:bg-[var(--color-les-panel)] md:p-10"
            >
              <div
                aria-hidden
                className="absolute left-0 top-0 h-1 w-0 transition-all duration-500 group-hover:w-full motion-reduce:transition-none"
                style={{ background: c.accent }}
              />
              <span className="text-[16px] font-bold uppercase tracking-[0.2em]" style={{ color: c.accent }}>
                {c.label}
              </span>
              <h3 className="ao-poster text-[22px] font-semibold leading-tight" style={{ color: c.accent }}>
                {c.title}
              </h3>
              <p className="text-[16px] leading-[1.6] text-[var(--color-les-muted)]">{c.body}</p>
            </div>
          ))}
        </div>

        <p className="mb-8 mt-14 text-[20px] text-[var(--color-les-lime)]">That&apos;s the synergy.</p>
      </div>

      <div className={container}>
        <Ticker text="Brands · Artists · Audiences · Live Events · One Synergy" />
      </div>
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
    <section className={`w-full bg-[var(--color-les-panel)] py-24 ${sectionPad}`}>
      <div className={container}>
        <div className="mb-14 flex flex-col gap-3">
          <SectionLabel>Your Questions, Answered</SectionLabel>
          <div aria-hidden className="h-px w-40 bg-[var(--color-les-line)]" />
          <h2 className="ao-poster max-w-3xl text-[clamp(36px,5vw,52px)] font-black uppercase leading-[1.0] text-[var(--color-les-cream)]">
            Before We Get <span className="text-[var(--color-les-lime)]">Started</span>.
          </h2>
        </div>
        <ArtistsFaq faqs={FAQS} />
      </div>
    </section>
  );
}

// ─── CTA ──────────────────────────────────────────────────────────────────────

function CTASection() {
  return (
    <section className={`relative w-full overflow-hidden bg-[var(--color-les-lime)] py-24 ${sectionPad}`}>
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-0 select-none">
        <span
          className="ao-poster block font-black uppercase leading-none text-[#c8e830]"
          style={{ fontSize: "clamp(80px, 14vw, 220px)" }}
        >
          PARTNER
        </span>
      </div>

      <div className={`${container} relative z-10`}>
        <div className="flex max-w-4xl flex-col gap-7">
          <SectionLabel color={INK}>Become an Event Partner</SectionLabel>
          <div aria-hidden className="h-px w-40 bg-[var(--color-les-ink)]/20" />
          <h2 className="ao-poster text-[clamp(44px,6vw,88px)] font-black uppercase leading-[1.0] text-[var(--color-les-ink)]">
            Tell us what you&apos;re bringing to the stage.
          </h2>
          <p className="max-w-xl text-[18px] leading-[1.6] text-[var(--color-les-ink)]/70">
            Set-up your Artist / Event Organiser profile. Share your event plans, audience and ticketing details.
            We&apos;ll review whether there is a suitable opportunity and discuss next steps.
          </p>
          <div>
            <Link href={SIGN_UP} className="ao-btn ao-btn-secondary w-fit">
              Become an Event Partner →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ArtistsPage() {
  return (
    <div className="w-full overflow-x-hidden bg-[var(--color-les-ink)]">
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
