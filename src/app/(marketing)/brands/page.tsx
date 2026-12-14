import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSitePackages } from "@/lib/site-packages";
import { PackageCards } from "@/components/site/PackageCards";
import { placeholderForCategory } from "@/lib/event-images";
import { Marquee } from "@/components/site/Marquee";
import { FinalCta } from "@/components/site/FinalCta";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/brands",
  title: "Brand Campaigns & Audience Insights | Live En Synergy",
  description:
    "Connect with audiences through live events. Build brand awareness, conduct interactive research and gain valuable consumer insights with Live En Synergy.",
});

/**
 * "For brands" (Figma site design: #82, copy revised in the Nov 2026 Figma
 * "Brands" page). Prices and participant numbers come from campaign_packages
 * via getSitePackages(); question limits and event scope from PACKAGE_DETAILS
 * (src/lib/site-packages.ts), shared with /packages.
 */
const CAN_DO = [
  { title: "Reach", body: "Connect your brand with relevant live-event audiences through participating artists and event organisers." },
  { title: "Engage", body: "Bring your brand into the audience experience through a thoughtfully designed survey featuring brand identity and campaign content." },
  { title: "Understand", body: "Discover what audiences think and value through anonymised survey responses and meaningful research insights." },
  { title: "Support", body: "Help make live experiences more rewarding by funding audience incentives and supporting participating events." },
];

const BRAND = "var(--color-les-teal)";
const JOURNEY = [
  { actor: "Brand", color: BRAND, title: "Research objectives", body: "You define what you want to discover about your audiences, giving your campaign a clear purpose and direction." },
  { actor: "Live En Synergy", color: BRAND, title: "Survey design", body: "We bring your objectives to life through a custom-designed questionnaire and branded campaign experience." },
  { actor: "Artist & event", color: "var(--color-les-coral)", title: "Audience promotion", body: "Participating artists and event organisers introduce the campaign to their audiences, helping bring your brand into the live-event community." },
  { actor: "Audience", color: "var(--color-les-lime)", title: "Survey participation", body: "Audiences take part by sharing their opinions, preferences and feedback through the campaign survey." },
  { actor: "Audience", color: "var(--color-les-lime)", title: "Incentives & event engagement", body: "Eligible participants can enjoy event-ticket discounts or other approved benefits, creating additional opportunities to engage with participating live events." },
  { actor: "Brand", color: BRAND, title: "Insights & reporting", body: "You receive anonymised survey responses, aggregated insights and campaign reporting to help you better understand your audiences." },
];

const DELIVERS = [
  { icon: "◈", title: "Audience reach", body: "Put your brand in front of real audiences at live events." },
  { icon: "◉", title: "Research", body: "Gather valuable consumer feedback through tailored research surveys." },
  { icon: "◎", title: "Engagement", body: "Encourage meaningful participation by offering audiences tangible benefits." },
  { icon: "◐", title: "Brand awareness", body: "Increase brand visibility through measurable, branded campaign touchpoints." },
  { icon: "♡", title: "Emotional connection", body: "Connect your brand with positive live-event experiences that audiences value." },
  { icon: "▲", title: "Audience insights", body: "Uncover audience opinions, preferences and feedback to inform better decisions." },
];

const PURPOSE = [
  { color: "var(--color-les-teal)", title: "Brands gain insight", body: "Connect with relevant audiences and gain a better understanding of their awareness, preferences, opinions and perceptions through meaningful research." },
  { color: "var(--color-les-lime)", title: "Audiences gain value", body: "Share your views, take part in engaging brand campaigns and enjoy access to event-ticket discounts or other approved benefits." },
  { color: "var(--color-les-coral)", title: "Artists & events gain support", body: "Bring new opportunities for audience engagement and provide valuable incentives, with any additional support agreed as part of the campaign arrangements." },
];

export default async function BrandsPage() {
  const supabase = await createClient();
  const { fixed, custom } = await getSitePackages(supabase);
  const surveyImage = placeholderForCategory("music");

  return (
    <div className="overflow-x-hidden">
      {/* Hero */}
      <section className="les-wedge-down relative flex min-h-[85vh] flex-col justify-center overflow-hidden bg-[var(--color-les-lime)] px-5 pb-40 pt-24 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute left-[-2%] top-[8%] select-none whitespace-nowrap text-[var(--color-les-ink)]/[0.07]"
          style={{ fontSize: "clamp(120px, 22vw, 320px)" }}
        >
          BRANDS
        </p>
        <div className="relative z-10 mx-auto w-full max-w-[1200px]">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-[2px] w-8 bg-[var(--color-les-ink)]" />
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">More than market research</p>
          </div>
          <h1 className="les-poster text-[var(--color-les-ink)]" style={{ fontSize: "clamp(52px, 9vw, 128px)" }}>
            Bring your brand
            <br />
            closer to
            <br />
            your audience.
          </h1>
          <p className="mt-10 max-w-[640px] text-lg leading-relaxed text-[var(--color-les-ink)]">
            When a brand works with Live En Synergy, its campaign goes beyond audience insight, contributing to the
            live-event ecosystem and creating real engagement around participating events.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a href="#packages" className="btn btn-dark h-[52px] px-8">
              Explore packages →
            </a>
            <a
              href="#journey"
              className="btn h-[52px] border border-[var(--color-les-ink)] px-8 text-[var(--color-les-ink)] hover:bg-[var(--color-les-ink)]/10"
            >
              How it works
            </a>
          </div>
        </div>
        <div className="absolute bottom-[16%] right-10 hidden h-[120px] w-[120px] items-center justify-center rounded-full border-2 border-[var(--color-les-ink)]/30 lg:flex">
          <p className="les-poster text-center text-[13px] text-[var(--color-les-ink)]">
            FOR
            <br />
            BRANDS
          </p>
        </div>
      </section>

      <Marquee words={["Reach", "Engage", "Understand", "Support"]} />

      {/* What your campaign can do */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-16 flex items-baseline gap-4">
            <p className="les-eyebrow">Your campaign can</p>
            <div className="h-px flex-1 bg-[var(--color-les-line)]" />
          </div>
          <div className="grid gap-px bg-[var(--color-les-line)] md:grid-cols-2 lg:grid-cols-4">
            {CAN_DO.map((c, i) => (
              <div key={c.title} className="group flex flex-col gap-4 bg-[var(--color-les-ink)] p-8 transition-colors hover:bg-[var(--color-les-panel)]">
                <p className="text-[11px] text-[var(--color-les-line)] transition-colors group-hover:text-[var(--color-les-lime)]">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h2 className="les-poster break-words text-[clamp(36px,3.4vw,48px)] text-[var(--color-les-lime)]">{c.title}</h2>
                <p className="mt-auto text-sm leading-relaxed text-[var(--color-les-muted)]">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* More than a survey */}
      <section className="les-wedge-up relative overflow-hidden bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto grid max-w-[1200px] items-center gap-16 lg:grid-cols-2">
          <div className="flex flex-col gap-8">
            <p className="les-eyebrow text-[var(--color-les-coral)]">The campaign experience</p>
            <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(52px, 7vw, 88px)" }}>
              More
              <br />
              than a
              <br />
              survey.
            </h2>
            <p className="text-[17px] leading-relaxed text-[var(--color-les-muted)]">
              Every campaign brings together meaningful research and brand storytelling in one engaging audience
              experience. Your brand comes to life through a custom-designed survey featuring your logo, tagline, images
              and video, creating an opportunity to connect with audiences while gathering valuable feedback.
            </p>
            <p className="border-l-2 border-[var(--color-les-lime)] pl-5 text-[15px] leading-relaxed text-[var(--color-les-cream)]">
              Eligible audiences may receive event ticket discounts or other approved benefits, in accordance with the
              applicable campaign terms.
            </p>
          </div>
          <div className="relative" aria-hidden>
            <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-[20px] bg-[var(--color-les-line)]" />
            <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-[20px] bg-[#1a3020]" />
            <div className="relative flex flex-col gap-5 rounded-[20px] bg-[var(--color-les-cream)] p-8">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">Illustrative survey experience</p>
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={`h-2 w-2 rounded-full ${i === 0 ? "bg-[var(--color-les-ink)]" : "bg-[var(--color-les-ink)]/20"}`} />
                  ))}
                </div>
              </div>
              <p className="les-poster text-xl text-[var(--color-les-ink)]">ABC / YOUR BRAND</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={surveyImage} alt="Branded interactive survey designed for audience research" className="h-[160px] w-full rounded-xl object-cover" />
              <p className="les-poster text-[28px] text-[var(--color-les-ink)]">Tell us what matters to you.</p>
              <p className="text-[15px] text-[var(--color-les-ink)]">What matters most when choosing a new product?</p>
              {["Quality and performance", "Value for money", "Brand values"].map((a, i) => (
                <p
                  key={a}
                  className={`rounded-lg border px-4 py-3 text-sm ${
                    i === 0
                      ? "border-[var(--color-les-ink)] bg-[var(--color-les-ink)] text-[var(--color-les-lime)]"
                      : "border-[var(--color-les-ink)]/20 text-[var(--color-les-ink)]"
                  }`}
                >
                  {i === 0 ? "●" : "○"}&nbsp;&nbsp;{a}
                </p>
              ))}
              <p className="flex h-12 items-center justify-center rounded-lg bg-[var(--color-les-lime)] text-xs font-bold text-[var(--color-les-ink)]">
                NEXT →
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section id="journey" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="les-eyebrow mb-4">From objective to insight</p>
          <h2 className="les-poster mb-16 text-[var(--color-les-cream)]" style={{ fontSize: "clamp(40px, 6vw, 80px)" }}>
            Bringing value
            <br />
            at every <span className="text-[var(--color-les-lime)]">connection.</span>
          </h2>
          <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)]">
            {JOURNEY.map((s, i) => (
              <details
                key={s.title}
                open={i === 0}
                className="group border-b border-[var(--color-les-line)] last:border-b-0 open:bg-[var(--color-les-panel)] open:shadow-[inset_3px_0_var(--actor)]"
                style={{ ["--actor" as string]: s.color }}
              >
                <summary className="flex cursor-pointer list-none items-center gap-6 px-6 py-6 md:px-8 [&::-webkit-details-marker]:hidden">
                  <span
                    className="les-poster shrink-0 text-[var(--color-les-line)] transition-colors group-open:[color:var(--actor)]"
                    style={{ fontSize: "clamp(32px, 4vw, 56px)" }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="hidden w-[150px] shrink-0 text-[11px] uppercase tracking-[0.18em] sm:block" style={{ color: s.color }}>
                    {s.actor}
                  </span>
                  <span className="les-poster min-w-0 flex-1 text-2xl text-[var(--color-les-cream)] lg:text-[32px]">{s.title}</span>
                  <span className="shrink-0 text-xl text-[var(--color-les-muted)] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[600px] px-6 pb-6 text-[15px] leading-relaxed text-[var(--color-les-muted)] md:pl-[calc(2rem+56px+24px)]">
                  {s.body}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* What it delivers */}
      <section className="les-wedge-down bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="mb-8 text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">A more meaningful way to connect</p>
          <h2 className="les-poster mb-16 text-[var(--color-les-ink)]" style={{ fontSize: "clamp(40px, 6vw, 80px)" }}>
            From audience
            <br />
            participation to
            <br />
            useful insight.
          </h2>
          <div className="grid gap-px bg-[var(--color-les-ink)]/20 sm:grid-cols-2 lg:grid-cols-3">
            {DELIVERS.map((d) => (
              <div key={d.title} className="group flex flex-col gap-4 bg-[var(--color-les-lime)] p-8 lg:p-10">
                <p aria-hidden className="text-[40px] leading-none text-[var(--color-les-ink)]/30 transition-colors group-hover:text-[var(--color-les-ink)]/60">
                  {d.icon}
                </p>
                <h3 className="les-poster text-[32px] text-[var(--color-les-ink)]">{d.title}</h3>
                <p className="text-[15px] leading-relaxed text-[var(--color-les-ink)]/70">{d.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Purpose */}
      <section className="les-wedge-up bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="les-eyebrow mb-8 text-[var(--color-les-coral)]">Our bigger purpose</p>
          <div className="grid gap-16 lg:grid-cols-2">
            <div>
              <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(48px, 7vw, 96px)" }}>
                More engagement.
                <br />
                More experiences.
                <br />
                More live events.
              </h2>
              <p className="mt-8 max-w-[460px] leading-relaxed text-[var(--color-les-muted)]">
                Our goal is to create more reasons for people to discover, engage with and attend live events. Live En
                Synergy brings together insights for brands, audience participation and campaign incentives to create
                value around the experiences people care about.
              </p>
            </div>
            <div className="flex flex-col justify-center gap-6">
              {PURPOSE.map((p) => (
                <div key={p.title} className="border-l-2 pl-6 transition-all hover:pl-8" style={{ borderColor: p.color }}>
                  <h3 className="les-poster mb-2 text-[26px]" style={{ color: p.color }}>
                    {p.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-les-muted)]">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Packages */}
      <section id="packages" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="les-eyebrow mb-4">Your campaign starts here</p>
          <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
            <h2 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(40px, 6vw, 80px)" }}>
              Find your
              <br />
              campaign fit.
            </h2>
            <div className="max-w-[420px]">
              <p className="leading-relaxed text-[var(--color-les-muted)]">
                Research packages designed around your objectives and the scale of your campaign.
              </p>
              <Link href="/packages#compare" className="mt-3 inline-block text-sm font-bold text-[var(--color-les-lime)] hover:underline">
                Compare packages in detail →
              </Link>
            </div>
          </div>
          <PackageCards fixed={fixed} custom={custom} />
        </div>
      </section>

      <FinalCta />
    </div>
  );
}
