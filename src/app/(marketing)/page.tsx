import Link from "next/link";
import { Marquee } from "@/components/site/Marquee";
import { FinalCta } from "@/components/site/FinalCta";
import { LiveEventCards } from "@/components/site/LiveEventCards";
import { createClient } from "@/lib/supabase/server";
import { getPublicLiveEvents } from "@/lib/public-event";
import { FAQS } from "@/lib/faqs";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";
import { publicOrigin } from "@/lib/public-origin";
import "./home.css";

export const metadata = pageMetadata({
  path: "/",
  title: "Live En Synergy | Where Brands, Artists & Audiences Win Together",
  description:
    "Live En Synergy connects brands, artists and audiences through interactive research, audience engagement and brand-funded incentives linked to live events.",
});

/**
 * Home page in the public-site design (#82): lime hero, marquee, the three
 * sides of the platform, how it works, live campaigns, what a brand gets,
 * packages teaser, FAQs, closing band. Copy carried over from the previous
 * home page (already on the new model and "partner" wording); package
 * prices come from campaign_packages, live events from public_live_events()
 * (0095) — that section hides itself when there's nothing live. Lives in the
 * (marketing) group so it shares the site header/footer and loading state.
 */

const SIDES = [
  {
    eyebrow: "For brands",
    title: "Real audiences, real answers.",
    body: "Choose a campaign package and tell us who you want to reach. We put your brand in front of live-event audiences and come back with research, insights and a performance report.",
    href: "/brands",
    cta: "Explore brand campaigns",
    color: "var(--color-les-lime)",
  },
  {
    eyebrow: "For artists & organisers",
    title: "Partnership for your events.",
    body: "List your upcoming events. When a brand campaign fits, we match it to you: you share it with your audience through agreed channels, they get a ticket discount for taking part, and we pay per valid participant.",
    href: "/artists",
    cta: "Partner with us",
    color: "var(--color-les-coral)",
  },
  {
    eyebrow: "For audiences",
    title: "Share your view, get a reward.",
    body: "Go to events you'd love anyway and answer the partner's short survey. Once your response passes our quality check, you get a discount code.",
    href: "/events",
    cta: "Find a live campaign",
    color: "var(--color-les-teal)",
  },
];

const STEPS = [
  {
    title: "A brand chooses a package",
    body: "The brand picks a campaign package and tells us its objective, target audience, location and what it wants to learn. Our team sets up the campaign and its research survey.",
  },
  {
    title: "We match it to live events",
    body: "We select suitable artists' and organisers' events and audiences. The artist or organiser shares the campaign with their audience through the agreed channels, such as social media posts.",
  },
  {
    title: "Audiences take part",
    body: "Fans answer the brand's survey. Responses that pass our quality check earn a ticket discount code (checking in at the event is optional), and the brand gets the insights.",
  },
];

const BENEFITS = [
  ["Reach", "Put your brand in front of real live-event audiences."],
  ["Targeting", "Define your audience by demographics, interests and event type."],
  ["Research", "Collect targeted consumer feedback through a custom research survey."],
  ["Engagement", "Incentivise genuine participation with a tangible consumer benefit."],
  ["Brand awareness", "Build awareness through branded campaign touchpoints you can measure."],
  ["Emotional impact", "Associate your brand with a positive experience people value."],
  ["Insights", "Understand your audience through demographics, responses and findings."],
  ["Measurement", "See reach, engagement and brand perception in a performance report."],
  ["Campaign management", "We run it from setup and recruitment to rewards and reporting."],
];

const gbp = (n: number) => `£${Number(n).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

export default async function HomePage() {
  const supabase = await createClient();
  const [live, { data: pkgRows }] = await Promise.all([
    getPublicLiveEvents(supabase),
    supabase.from("campaign_packages").select("price_gbp").eq("is_active", true).not("price_gbp", "is", null),
  ]);
  const prices = ((pkgRows ?? []) as { price_gbp: number }[]).map((p) => Number(p.price_gbp));
  const fromPrice = prices.length ? Math.min(...prices) : null;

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

  return (
    <div className="overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
        {/* Hero */}
        <section className="les-wedge-down relative flex min-h-[85vh] flex-col justify-center overflow-hidden bg-[var(--color-les-lime)] px-5 pb-40 pt-20 md:px-10">
          <p
            aria-hidden
            className="les-poster pointer-events-none absolute right-[-3%] top-[6%] select-none whitespace-nowrap text-[var(--color-les-ink)]/[0.07]"
            style={{ fontSize: "calc((min(clamp(140px, 26vw, 380px),var(--les-knee,9999px)) + max(clamp(140px, 26vw, 380px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}
          >
            LIVE
          </p>
          {/* Gridlines (home.css) from the client's gridlines Make file. */}
          <div aria-hidden className="hm-grid" />
          <div className="relative z-10 mx-auto w-full max-w-[1200px]">
            <div className="mb-6 flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[var(--color-les-ink)]" />
              <p className="text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">
                A partnership marketplace for live events
              </p>
            </div>
            <h1 className="les-poster text-[var(--color-les-ink)]" style={{ fontSize: "calc((min(clamp(56px, 10vw, 140px),var(--les-knee,9999px)) + max(clamp(56px, 10vw, 140px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
              Where brands,
              <br />
              artists &amp; audiences
              <br />
              win together.
            </h1>
            <p className="mt-10 max-w-[600px] text-lg leading-relaxed text-[var(--color-les-ink)]">
              Brands reach real live-event audiences and learn what they think. Artists get partnered. Fans share their
              view and can unlock a ticket discount for eligible campaigns.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/brands" className="btn btn-dark h-[52px] px-8">
                I&apos;m a brand →
              </Link>
              <Link
                href="/auth/sign-up?role=artist"
                className="btn h-[52px] border border-[var(--color-les-ink)] px-8 text-[var(--color-les-ink)] hover:bg-[var(--color-les-ink)]/10"
              >
                I&apos;m an artist / organiser
              </Link>
              <Link
                href="/events"
                className="btn h-[52px] border border-[var(--color-les-ink)] px-8 text-[var(--color-les-ink)] hover:bg-[var(--color-les-ink)]/10"
              >
                Find an event
              </Link>
            </div>
          </div>
        </section>

        <Marquee words={["Brands", "Artists", "Audiences", "Live events"]} />

        {/* What Live En Synergy is — the readable intro from the indexing brief (14 Dec) */}
        <section className="px-5 pt-24 md:px-10">
          <div className="mx-auto grid max-w-[1200px] gap-10 lg:grid-cols-[5fr_7fr]">
            <div>
              <p className="les-eyebrow mb-4">About Live En Synergy</p>
              <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "calc((min(clamp(36px, 5vw, 64px),var(--les-knee,9999px)) + max(clamp(36px, 5vw, 64px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
                Bringing brand insights, audience engagement and live events together.
              </h2>
            </div>
            <div className="flex flex-col gap-5 text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-muted)]">
              <p>
                Live En Synergy is an audience engagement and brand insights platform that brings brands, artists, event
                organisers and audiences together through interactive research campaigns linked to live events.
              </p>
              <p>
                We help brands connect with audiences, understand consumer preferences and gather meaningful insights
                through branded surveys and audience participation. In collaboration with artists and event organisers,
                our platform creates opportunities for audiences to take part in engaging campaigns and receive
                event-related incentives, such as ticket discounts.
              </p>
              <p>
                From brand awareness and audience engagement to consumer research and actionable insights, Live En Synergy
                creates a connected experience that delivers value for brands, supports live events and gives audiences
                more reasons to participate.
              </p>
              <p className="text-[var(--color-les-cream)]">
                Discover a new way to connect brands with the energy of live events through Live En Synergy.
              </p>
            </div>
          </div>
        </section>

        {/* Three sides */}
        <section className="px-5 py-24 md:px-10">
          <div className="mx-auto max-w-[1200px]">
            <div className="mb-16 flex items-baseline gap-4">
              <p className="les-eyebrow">Everyone wins</p>
              <div className="h-px flex-1 bg-[var(--color-les-line)]" />
            </div>
            <div className="grid gap-px bg-[var(--color-les-line)] lg:grid-cols-3">
              {SIDES.map((s) => (
                <Link
                  key={s.eyebrow}
                  href={s.href}
                  className="group flex flex-col gap-5 bg-[var(--color-les-ink)] p-8 transition-colors hover:bg-[var(--color-les-panel)] md:p-10"
                >
                  <p className="text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase tracking-[0.18em]" style={{ color: s.color }}>
                    {s.eyebrow}
                  </p>
                  <h2 className="les-poster text-[length:calc((min(44px,var(--les-knee,9999px))_+_max(44px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[var(--color-les-cream)]">{s.title}</h2>
                  <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-muted)]">{s.body}</p>
                  <p className="mt-auto pt-4 text-sm font-bold transition-transform group-hover:translate-x-1" style={{ color: s.color }}>
                    {s.cta} →
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="les-wedge-up relative scroll-mt-20 overflow-hidden bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
          <div aria-hidden className="hm-grid hm-grid-cream hm-grid-faint" />
          <div className="relative mx-auto max-w-[1200px]">
            <p className="les-eyebrow mb-4 text-[var(--color-les-coral)]">How it works</p>
            <h2 className="les-poster mb-16 text-[var(--color-les-cream)]" style={{ fontSize: "calc((min(clamp(44px, 7vw, 88px),var(--les-knee,9999px)) + max(clamp(44px, 7vw, 88px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
              Three steps.
              <br />
              Three winners.
            </h2>
            <ol className="grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex flex-col gap-4 border-t border-[var(--color-les-line)] pt-6">
                  <span className="les-poster text-[length:calc((min(64px,var(--les-knee,9999px))_+_max(64px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[var(--color-les-lime)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="les-poster text-[length:calc((min(30px,var(--les-knee,9999px))_+_max(30px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[var(--color-les-cream)]">{s.title}</h3>
                  <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-muted)]">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Live now — real campaigns only; hidden when none are live */}
        {live.length > 0 && (
          <section className="px-5 py-24 md:px-10">
            <div className="mx-auto max-w-[1200px]">
              <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="les-eyebrow mb-4">Live now</p>
                  <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "calc((min(clamp(40px, 6vw, 72px),var(--les-knee,9999px)) + max(clamp(40px, 6vw, 72px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
                    Take part, get a<br />
                    ticket discount.
                  </h2>
                </div>
                <Link href="/events" className="btn btn-ghost h-[52px] px-8">
                  All events →
                </Link>
              </div>
              <LiveEventCards events={live.slice(0, 3)} />
            </div>
          </section>
        )}

        {/* What a campaign gives a brand */}
        <section className="les-wedge-down relative overflow-hidden bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10 lg:pb-32 lg:pt-20">
          <div className="mx-auto max-w-[1200px]">
            <p className="mb-8 lg:mb-6 text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">For brands</p>
            <div className="mb-16 lg:mb-10 flex flex-wrap items-end justify-between gap-8">
              <h2 className="les-poster text-[var(--color-les-ink)]" style={{ fontSize: "calc((min(clamp(40px, 6vw, 80px),var(--les-knee,9999px)) + max(clamp(40px, 6vw, 80px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
                More than
                <br />
                market research.
              </h2>
              <div className="flex flex-col items-start gap-4">
                {fromPrice != null && (
                  <p className="les-poster text-[length:calc((min(40px,var(--les-knee,9999px))_+_max(40px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[var(--color-les-ink)]">
                    Packages from {gbp(fromPrice)}
                    <span className="ml-2 align-middle font-sans text-xs font-normal">ex. VAT</span>
                  </p>
                )}
                <Link href="/packages" className="btn btn-dark h-[52px] px-8">
                  See packages →
                </Link>
              </div>
            </div>
            <div className="grid gap-px bg-[var(--color-les-ink)]/20 sm:grid-cols-2 lg:grid-cols-3">
              {BENEFITS.map(([title, body]) => (
                <div key={title} className="flex flex-col gap-3 bg-[var(--color-les-lime)] p-8 lg:p-7">
                  <h3 className="les-poster text-[length:calc((min(30px,var(--les-knee,9999px))_+_max(30px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[var(--color-les-ink)]">{title}</h3>
                  <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-ink)]/70">{body}</p>
                </div>
              ))}
            </div>
          </div>
          {/* Over the opaque benefit tiles so the grid reads through them, as in the design */}
          <div aria-hidden className="hm-grid" />
        </section>

        {/* FAQs */}
        <section className="px-5 py-24 md:px-10">
          <div className="mx-auto max-w-[900px]">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="les-eyebrow mb-4">The short answers</p>
                <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "calc((min(clamp(40px, 6vw, 72px),var(--les-knee,9999px)) + max(clamp(40px, 6vw, 72px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
                  Frequently asked.
                </h2>
              </div>
              <Link href="/how-it-works#faqs" className="btn btn-ghost h-[52px] px-8">
                All FAQs →
              </Link>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)]">
              {FAQS.slice(0, 4).map((item) => (
                <details key={item.q} className="group border-b border-[var(--color-les-line)] last:border-b-0 open:bg-[var(--color-les-panel)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 [&::-webkit-details-marker]:hidden">
                    <span className="text-[length:calc((min(17px,var(--les-knee,9999px))_+_max(17px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[var(--color-les-cream)]">{item.q}</span>
                    <span className="shrink-0 text-xl text-[var(--color-les-lime)] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="px-6 pb-6 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-muted)]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Grid sits between the shared band's lime background and its z-10 content */}
        <div className="relative">
          <FinalCta />
          <div aria-hidden className="hm-grid z-[5]" />
        </div>
    </div>
  );
}
