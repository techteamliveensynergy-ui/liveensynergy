import Link from "next/link";
import { FaqCategoryLink } from "./FaqCategoryLink";
import { FaqExplorer } from "./FaqExplorer";
import { JourneySteps } from "./JourneySteps";
import { HiwEyebrow, HiwIcon } from "./ui";
import "./how-it-works.css";
import { pageMetadata } from "@/lib/seo";

/**
 * How It Works, ported from the client's Figma Make design ("How It Works
 * Page"): hero with the three-orbit synergy mark, the six-step journey,
 * three sides, "we connect the dots", lime CTA band and the searchable FAQ
 * explorer. Copy is the client's, verbatim (FAQ copy lives in content.ts).
 * The design's "Partner With Us" dialog was a preview stub that sent
 * nothing, so those buttons go to /contact instead.
 */

export const metadata = pageMetadata({
  path: "/how-it-works",
  title: "How Live En Synergy Works | From Engagement to Insights",
  description:
    "Discover how Live En Synergy connects brands, artists and audiences through research campaigns, interactive surveys, event incentives and actionable insights.",
});

const ORBITS = [
  { cx: 250, cy: 235, color: "#30d3bd", x: 250, y: 58, className: "hiw-orbit-a" },
  { cx: 236, cy: 235, color: "#ff7467", x: 59, y: 235, className: "hiw-orbit-b" },
  { cx: 264, cy: 235, color: "#d3f43b", x: 441, y: 235, className: "hiw-orbit-c" },
];

const SIDES = [
  {
    title: "For Brands",
    icon: "chart",
    text: "Reach audiences, conduct research and discover meaningful insights.",
    color: "var(--color-les-teal)",
    number: "01",
  },
  {
    title: "For Artists & Events",
    icon: "mic",
    text: "Bring new engagement opportunities and brand funded benefits to your audience.",
    color: "var(--color-les-coral)",
    number: "02",
  },
  {
    title: "For Audiences",
    icon: "people",
    text: "Share your views, participate and enjoy campaign benefits.",
    color: "var(--color-les-lime)",
    number: "03",
  },
];

const PULSE = "M209 245h12l7-14 10 34 13-52 12 42 8-23 8 13h12";

export default function HowItWorksPage() {
  return (
    <div className="les-design hiw overflow-x-clip text-les-cream">
      {/* Hero */}
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-50 top-[-180px] h-[700px] w-[800px] rounded-full bg-[radial-gradient(ellipse,#b9d72f0c,transparent_65%)]"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-4 px-6 pb-16 pt-16 md:grid-cols-[1.12fr_1fr] md:pb-18 md:pt-18 lg:px-12">
          <div className="relative z-10">
            <HiwEyebrow className="leading-4">How it works</HiwEyebrow>
            <h1 className="mt-7 font-poster font-bold text-[length:calc((min(clamp(66px,7.6vw,108px),var(--les-knee,9999px))_+_max(clamp(66px,7.6vw,108px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase leading-[.99] tracking-[-.025em] text-les-cream">
              From objectives
              <br />
              to <span className="text-les-lime">insight.</span>
            </h1>
            <p className="mt-7 text-lg font-medium">One Connected Journey. Meaningful Impact.</p>
            <p className="mt-4 max-w-[450px] text-sm leading-[1.85] text-les-muted">
              Live En Synergy brings brands, artists, event organisers and audiences together through research led
              campaigns that create meaningful engagement, participant benefits and valuable insights.
            </p>
            <a
              href="#journey"
              className="mt-8 inline-flex min-h-12 items-center gap-7 rounded-full bg-les-lime px-6 text-sm font-semibold text-les-ink transition-colors hover:bg-les-cream"
            >
              Explore the journey <HiwIcon name="arrow" className="h-4 w-4 rotate-90" />
            </a>
          </div>

          <div
            className="relative mx-auto mt-8 aspect-square w-full max-w-[470px] md:mt-0"
            role="img"
            aria-label="Brands, artists and events, and audiences connected through Live En Synergy"
          >
            <svg viewBox="0 0 500 500" className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
              <defs>
                <radialGradient id="hiw-halo">
                  <stop stopColor="#30d3bd" stopOpacity=".13" />
                  <stop offset=".65" stopColor="#d3f43b" stopOpacity=".035" />
                  <stop offset="1" stopColor="#09150e" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="hiw-spectrum" x1="165" y1="170" x2="340" y2="320" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#30d3bd" />
                  <stop offset=".52" stopColor="#d3f43b" />
                  <stop offset="1" stopColor="#ff7467" />
                </linearGradient>
                <linearGradient id="hiw-core" x1="190" y1="175" x2="310" y2="325" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#1b3023" />
                  <stop offset="1" stopColor="#0c1811" />
                </linearGradient>
                <filter id="hiw-glow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>
              <circle cx="250" cy="250" r="235" fill="url(#hiw-halo)" />
              {ORBITS.map((o) => (
                <g key={o.color}>
                  <circle cx={o.cx} cy={o.cy} r="177" stroke={o.color} strokeOpacity=".3" strokeWidth="1" />
                  <g className={o.className} style={{ transformOrigin: `${o.cx}px ${o.cy}px` }}>
                    <circle cx={o.x} cy={o.y} r="4" fill={o.color} />
                  </g>
                </g>
              ))}
              <circle cx="250" cy="250" r="68" fill="url(#hiw-core)" stroke="url(#hiw-spectrum)" strokeOpacity=".45" />
              <circle cx="250" cy="250" r="61" stroke="#eaf7cf" strokeOpacity=".06" />
              <g transform="translate(0 11)">
                <path
                  d={PULSE}
                  stroke="url(#hiw-spectrum)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#hiw-glow)"
                  opacity=".6"
                />
                <path d={PULSE} stroke="url(#hiw-spectrum)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-[9%] flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-[#11271d] px-5 py-4 text-les-teal shadow-xl"
              style={{ borderColor: "color-mix(in srgb, var(--color-les-teal) 35%, transparent)" }}
            >
              <HiwIcon name="chart" />
              <span className="font-condensed text-xl font-semibold uppercase tracking-wide">Brands</span>
            </div>
            <div
              aria-hidden="true"
              className="absolute bottom-[20%] left-0 flex items-center gap-2 rounded-lg border bg-[#211e17] px-3 py-4 text-les-coral shadow-xl sm:gap-3 sm:px-4"
              style={{ borderColor: "color-mix(in srgb, var(--color-les-coral) 35%, transparent)" }}
            >
              <HiwIcon name="mic" />
              <span className="font-condensed text-base font-semibold uppercase sm:text-lg">Artists &amp; Events</span>
            </div>
            <div
              aria-hidden="true"
              className="absolute bottom-[20%] right-0 flex items-center gap-2 rounded-lg border bg-[#1d2713] px-3 py-4 text-les-lime shadow-xl sm:gap-3 sm:px-4"
              style={{ borderColor: "color-mix(in srgb, var(--color-les-lime) 35%, transparent)" }}
            >
              <HiwIcon name="people" />
              <span className="font-condensed text-base font-semibold uppercase sm:text-lg">Audiences</span>
            </div>
            <p aria-hidden="true" className="absolute bottom-[3%] w-full text-center text-xs font-semibold uppercase tracking-[.2em] text-les-muted">
              Connected by Live En Synergy
            </p>
          </div>
        </div>
        <div className="border-y">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5 lg:px-12">
            <p className="text-xs uppercase tracking-[.16em] text-les-muted">Meaningful connections. VALUABLE INSIGHTS.</p>
            <p className="flex items-center gap-4 font-condensed text-xl font-semibold uppercase tracking-wide">
              <span>Reach.</span>
              <span className="text-les-teal">Engage.</span>
              <span className="text-les-lime">Understand.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section id="journey" className="relative scroll-mt-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 select-none font-condensed text-[length:calc((min(230px,var(--les-knee,9999px))_+_max(230px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-semibold leading-none text-les-cream/[.018]"
        >
          JOURNEY
        </div>
        <JourneySteps
          intro={
            <>
              <HiwEyebrow>From objective to insight</HiwEyebrow>
              <h2 className="mt-7 font-poster font-bold text-[length:calc((min(clamp(52px,5.5vw,74px),var(--les-knee,9999px))_+_max(clamp(52px,5.5vw,74px)_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase leading-[1.04] tracking-[-.015em] text-les-cream">
                Bringing value
                <br />
                at every
                <br />
                <span className="text-les-lime">connection.</span>
              </h2>
              <p className="mt-6 max-w-xs text-sm leading-relaxed text-les-muted">
                A connected process. A shared purpose.
                <br />
                Here’s how we bring it all together.
              </p>
            </>
          }
        />
      </section>

      {/* Three sides */}
      <section id="synergy" className="scroll-mt-24 border-y bg-les-panel">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-12">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <HiwEyebrow>Everyone has a part to play</HiwEyebrow>
              <h2 className="mt-5 font-poster font-bold text-5xl uppercase text-les-cream md:text-6xl">
                Three sides. <span className="text-les-lime">One synergy.</span>
              </h2>
            </div>
            <p className="max-w-[250px] text-sm leading-relaxed text-les-muted">
              Different perspectives.
              <br />
              Value that connects us all.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {SIDES.map((card, i) => (
              <FaqCategoryLink
                key={card.title}
                category={i + 1}
                className="group rounded-xl border bg-les-ink p-7 transition-colors hover:border-les-cream/30!"
              >
                <div className="mb-9 flex items-center justify-between" style={{ color: card.color }}>
                  <HiwIcon name={card.icon} className="h-7 w-7" />
                  <span className="text-xs tracking-wider text-les-muted">{card.number}</span>
                </div>
                <h3 className="font-condensed text-3xl font-semibold text-les-cream">{card.title}</h3>
                <p className="mt-3 min-h-16 text-sm leading-7 text-les-muted">{card.text}</p>
                <span className="mt-7 flex items-center gap-2 text-xs font-semibold" style={{ color: card.color }}>
                  Explore your questions{" "}
                  <HiwIcon name="diagonal" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </FaqCategoryLink>
            ))}
          </div>
        </div>
      </section>

      {/* We connect the dots */}
      <section className="mx-auto grid max-w-7xl items-center gap-7 px-6 py-18 md:grid-cols-2 lg:px-12">
        <div>
          <HiwEyebrow>We connect the dots</HiwEyebrow>
          <h2 className="mt-5 font-poster font-bold text-[length:calc((min(44px,var(--les-knee,9999px))_+_max(44px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase leading-[1.08] text-les-cream">
            Planned. Coordinated.
            <br />
            <span className="text-les-teal">Delivered.</span>
          </h2>
        </div>
        <div>
          <p className="text-sm leading-[1.9] text-les-muted">
            From campaign preparation and survey design to audience participation, incentive coordination and
            reporting, Live En Synergy manages the journey to bring every part together.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium">
            {["One connected process", "Managed from start to finish"].map((t) => (
              <span key={t} className="flex items-center gap-2">
                <span className="text-les-teal" aria-hidden="true">
                  ✓
                </span>
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-les-lime text-les-ink">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-6 py-14 md:flex-row md:items-center lg:px-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em]">The next connection starts with you</p>
            <h2 className="mt-4 font-poster font-bold text-5xl md:text-[length:calc((min(58px,var(--les-knee,9999px))_+_max(58px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase leading-[1.1]">
              Let&apos;s create value together.
            </h2>
            <p className="mt-4 text-sm">Discover how Live En Synergy can bring your next campaign to life.</p>
          </div>
          <Link
            href="/contact"
            className="flex min-h-13 shrink-0 items-center justify-center gap-8 self-start rounded-full bg-les-ink px-7 text-sm font-semibold text-les-cream transition-colors hover:bg-[#263c27] md:self-auto"
          >
            Partner With Us <HiwIcon name="diagonal" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="scroll-mt-24">
        <div className="mx-auto max-w-[1000px] px-6 py-22 md:py-16">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[calc((min(3.84px,var(--les-knee,9999px))_+_max(3.84px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-les-lime">A little clarity goes a long way</p>
            <h2 className="mt-5 font-poster font-bold text-6xl md:mt-3 md:text-7xl uppercase text-les-cream">
              How can we <span className="text-les-lime">help?</span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-les-muted md:mt-3">
              Find answers about campaigns, partnerships, participation and more.
            </p>
          </div>

          <FaqExplorer />

          <div className="mt-12 flex flex-col items-center justify-between gap-5 rounded-xl border bg-[#121f16] p-6 sm:flex-row md:mt-10 md:py-5">
            <div className="flex items-center gap-4">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-les-lime"
                style={{ borderColor: "color-mix(in srgb, var(--color-les-lime) 25%, transparent)" }}
              >
                <HiwIcon name="info" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Still have a question?</h3>
                <p className="mt-1 text-sm text-les-muted">Let’s connect. We’re here to help.</p>
              </div>
            </div>
            <Link
              href="/contact"
              className="flex min-h-11 items-center gap-5 rounded-full border border-les-lime/50! px-5 text-sm text-les-lime transition-colors hover:bg-les-lime hover:text-les-ink"
            >
              Get in touch <HiwIcon name="diagonal" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
