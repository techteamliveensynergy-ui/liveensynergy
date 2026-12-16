import Link from "next/link";
import { HELP_CATEGORIES, HELP_STEPS } from "@/lib/help-centre";
import { SectionHeading } from "@/components/site/SectionHeading";
import { HelpCentre } from "./HelpCentre";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/how-it-works",
  title: "How Live En Synergy Works | From Engagement to Insights",
  description:
    "Discover how Live En Synergy connects brands, artists and audiences through research campaigns, interactive surveys, event incentives and actionable insights.",
});

/**
 * How it works + help centre (Figma "How It Works" page, Nov 2026). Replaces
 * the old /faqs page (which now redirects here). `?topic=brands|artists|
 * audiences|…` opens that help-centre category.
 */

const TOPICS: Record<string, number> = { general: 0, brands: 1, artists: 2, audiences: 3, campaigns: 4, privacy: 5 };

const SIDES = [
  { title: "For brands", topic: "brands", text: "Reach audiences, conduct research and discover meaningful insights.", accent: "var(--color-les-teal)", page: "/brands" },
  { title: "For artists & events", topic: "artists", text: "Bring new engagement opportunities and brand-funded benefits to your audience.", accent: "var(--color-les-coral)", page: "/artists" },
  { title: "For audiences", topic: "audiences", text: "Share your views, participate and enjoy campaign benefits.", accent: "var(--color-les-lime)", page: "/audience" },
];

export default async function HowItWorksPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const initialCategory = topic && topic in TOPICS ? TOPICS[topic] : null;

  return (
    <div className="overflow-x-hidden">
      {/* Hero */}
      <section className="relative overflow-hidden px-5 pb-24 pt-20 md:px-10">
        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="les-eyebrow mb-6">How it works</p>
            <h1 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(56px, 10vw, 140px)", lineHeight: 0.88 }}>
              One connected
              <br />
              experience.
              <br />
              <span className="text-[var(--color-les-lime)]">Shared value.</span>
            </h1>
            <p className="les-poster mt-8 text-[24px] text-[var(--color-les-cream)]">One connected journey. Meaningful impact.</p>
            <p className="mt-4 max-w-[540px] text-lg leading-relaxed text-[var(--color-les-muted)]">
              Live En Synergy brings brands, artists, event organisers and audiences together through research-led
              campaigns that create meaningful engagement, participant benefits and valuable insights.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="#journey" className="btn btn-primary h-[52px] px-8">
                Explore the journey →
              </Link>
              <Link href="#faqs" className="btn btn-ghost h-[52px] px-8">
                Find an answer
              </Link>
            </div>
          </div>

          {/* Three sides, connected */}
          <div role="img" aria-label="Brands, artists and events, and audiences connected through Live En Synergy" className="relative mx-auto aspect-square w-full max-w-[440px]">
            <div aria-hidden className="absolute inset-[12%] rounded-full border border-dashed border-[var(--color-les-line)]" />
            <div aria-hidden className="absolute inset-[26%] rounded-full border border-[var(--color-les-line)]" />
            <div
              aria-hidden
              className="absolute inset-[34%] grid place-items-center rounded-full text-center"
              style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-les-lime) 22%, transparent), transparent 70%)" }}
            >
              <p className="les-poster text-[15px] leading-tight text-[var(--color-les-cream)]">
                Connected by
                <br />
                Live En Synergy
              </p>
            </div>
            {[
              { label: "Brands", pos: "left-1/2 top-[4%] -translate-x-1/2", accent: "var(--color-les-teal)" },
              { label: "Artists & events", pos: "left-[2%] bottom-[16%]", accent: "var(--color-les-coral)" },
              { label: "Audiences", pos: "right-[2%] bottom-[16%]", accent: "var(--color-les-lime)" },
            ].map((n) => (
              <span
                key={n.label}
                aria-hidden
                className={`absolute ${n.pos} rounded-full border-2 bg-[var(--color-les-ink)] px-4 py-2 text-[12px] font-bold uppercase tracking-[0.12em]`}
                style={{ borderColor: n.accent, color: n.accent }}
              >
                {n.label}
              </span>
            ))}
          </div>
        </div>
        <div className="relative z-10 mx-auto mt-16 flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-t border-[var(--color-les-line)] pt-6">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-muted)]">Meaningful connections. Valuable insights.</p>
          <p className="les-poster text-[22px] text-[var(--color-les-cream)]">
            <span className="text-[var(--color-les-teal)]">Reach.</span> <span className="text-[var(--color-les-coral)]">Engage.</span>{" "}
            <span className="text-[var(--color-les-lime)]">Understand.</span>
          </p>
        </div>
      </section>

      {/* Journey */}
      <section id="journey" className="les-wedge-up scroll-mt-20 bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionHeading eyebrow="From objective to insight" eyebrowColor="var(--color-les-coral)">
              Bringing value
              <br />
              at every
              <br />
              <span className="text-[var(--color-les-lime)]">connection.</span>
            </SectionHeading>
            <p className="text-[17px] leading-relaxed text-[var(--color-les-muted)]">
              A connected process. A shared purpose.
              <br />
              Here&apos;s how we bring it all together.
            </p>
            <p className="mt-6 text-xs uppercase tracking-[0.16em] text-[var(--color-les-muted)]">Select a step to explore the process · 06 steps</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-ink)]">
            {HELP_STEPS.map((s, i) => (
              <details
                key={s.title}
                open={i === 0}
                className="group border-b border-[var(--color-les-line)] last:border-b-0 open:shadow-[inset_3px_0_var(--step)]"
                style={{ ["--step" as string]: s.color }}
              >
                <summary className="flex cursor-pointer list-none items-center gap-5 px-6 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="les-poster shrink-0 text-[36px] leading-none text-[var(--color-les-line)] transition-colors group-open:[color:var(--step)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] uppercase tracking-[0.18em]" style={{ color: s.color }}>
                      {s.role}
                    </span>
                    <span className="les-poster block text-[24px] text-[var(--color-les-cream)]">{s.short}</span>
                  </span>
                  <span aria-hidden className="shrink-0 text-xl text-[var(--color-les-muted)] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="px-6 pb-6 sm:pl-[4.6rem]">
                  <p className="font-semibold text-[var(--color-les-cream)]">{s.title}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-les-muted)]">{s.body}</p>
                  <p className="mt-3 border-l-2 pl-4 text-sm italic text-[var(--color-les-cream)]" style={{ borderColor: s.color }}>
                    {s.note}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Three sides */}
      <section id="synergy" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="Everyone has a part to play">
              Three sides. <span className="text-[var(--color-les-lime)]">One synergy.</span>
            </SectionHeading>
            <p className="mb-14 text-right text-[var(--color-les-muted)]">
              Different perspectives.
              <br />
              Value that connects us all.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {SIDES.map((s, i) => (
              <div key={s.title} className="les-lift flex flex-col gap-4 rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-8 hover:[border-color:var(--side)]" style={{ ["--side" as string]: s.accent }}>
                <span className="text-[11px]" style={{ color: s.accent }}>
                  0{i + 1}
                </span>
                <h3 className="les-poster text-[32px] text-[var(--color-les-cream)]">{s.title}</h3>
                <p className="flex-1 text-sm leading-relaxed text-[var(--color-les-muted)]">{s.text}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
                  <Link href={s.page} style={{ color: s.accent }}>
                    Learn more →
                  </Link>
                  <Link href={`/how-it-works?topic=${s.topic}#faqs`} className="text-[var(--color-les-cream)] hover:underline">
                    Explore your questions ↗
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Coordinated */}
      <section className="les-wedge-down bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] items-end gap-10 lg:grid-cols-2">
          <SectionHeading eyebrow="We connect the dots" tone="dark">
            Planned. Coordinated.
            <br />
            Delivered.
          </SectionHeading>
          <div className="mb-14">
            <p className="text-lg leading-relaxed text-[var(--color-les-ink)]">
              From campaign preparation and survey design to audience participation, incentive coordination and
              reporting, Live En Synergy manages the journey to bring every part together.
            </p>
            <ul className="mt-6 flex flex-wrap gap-3">
              {["One connected process", "Managed from start to finish"].map((t) => (
                <li key={t} className="rounded-full bg-[var(--color-les-ink)] px-4 py-2 text-sm text-[var(--color-les-lime)]">
                  ✓ {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Partner with us */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px] rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-8 md:p-12">
          <p className="les-eyebrow mb-4">The next connection starts with you</p>
          <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(40px, 6vw, 72px)" }}>
            Let&apos;s create value together.
          </h2>
          <p className="mt-4 max-w-[560px] text-[var(--color-les-muted)]">
            Discover how Live En Synergy can bring your next campaign to life. Tell us who you are:
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { label: "Brand", href: "/packages", accent: "var(--color-les-teal)" },
              { label: "Artist or event organiser", href: "/artists", accent: "var(--color-les-coral)" },
              { label: "Audience member", href: "/audience", accent: "var(--color-les-lime)" },
            ].map((o) => (
              <Link
                key={o.label}
                href={o.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-les-line)] bg-[var(--color-les-ink)] px-5 py-4 font-bold text-[var(--color-les-cream)] transition-colors hover:[border-color:var(--o)] hover:[color:var(--o)]"
                style={{ ["--o" as string]: o.accent }}
              >
                I&apos;m a{o.label.startsWith("A") ? "n" : ""} {o.label.toLowerCase()}
                <span aria-hidden>↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Help centre */}
      <section id="faqs" className="les-wedge-up scroll-mt-20 bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading
            eyebrow="A little clarity goes a long way"
            intro="Find answers about campaigns, partnerships, participation and more."
          >
            How can we <span className="text-[var(--color-les-lime)]">help?</span>
          </SectionHeading>
          <HelpCentre key={initialCategory ?? "none"} initialCategory={initialCategory} />
          <p className="mt-8 text-xs text-[var(--color-les-muted)]/70">
            {HELP_CATEGORIES.length} topics. For how we handle personal information, see our{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
