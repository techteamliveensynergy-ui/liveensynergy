import Link from "next/link";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { placeholderForCategory } from "@/lib/event-images";
import { Marquee } from "@/components/site/Marquee";
import { FinalCta } from "@/components/site/FinalCta";
import { BrandJourney } from "./BrandJourney";
import "./brands.css";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/brands",
  title: "Brand Campaigns & Audience Insights | Live En Synergy",
  description:
    "Connect with audiences through live events. Build brand awareness, conduct interactive research and gain valuable consumer insights with Live En Synergy.",
});

/**
 * "For brands" (the Figma site design, #82). Prices and participant numbers
 * come from campaign_packages, so this page can't disagree with what a
 * brand is invoiced; the per-package extras the table doesn't hold
 * (question counts, single/multi event) are PACKAGE_EXTRAS below, taken from
 * the client's design — move them into the table if admins need to edit them.
 */
type Pkg = {
  slug: string;
  name: string;
  description: string | null;
  participant_count: number | null;
  price_gbp: number | null;
  is_custom_price: boolean;
  min_price_gbp: number | null;
};

const PACKAGE_EXTRAS: Record<string, { accent: string; questions: string; events: string }> = {
  starter: { accent: "var(--color-les-lime)", questions: "16 pre-event survey questions", events: "One live event" },
  growth: { accent: "var(--color-les-coral)", questions: "18 pre-event survey questions, 10 post-event", events: "One live event" },
  premium: { accent: "var(--color-les-teal)", questions: "20 pre-event survey questions, 12 post-event", events: "Multiple live events" },
};

const gbp = (n: number) => `£${Number(n).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

const CAN_DO = [
  { title: "Reach", num: "01", body: "Connect your brand with relevant live-event audiences through participating artists and event organisers." },
  { title: "Engage", num: "02", body: "Bring your brand into the audience experience through a thoughtfully designed survey featuring brand identity and campaign content" },
  { title: "Understand", num: "03", body: "Discover what audiences think and value through anonymised survey responses and meaningful research insights." },
  { title: "Support", num: "04", body: "Help make live experiences more rewarding by funding audience incentives and supporting participating events." },
];

const svg = (children: ReactNode) => (
  <svg aria-hidden="true" className="h-[40px] w-[40px]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const DELIVERS: { title: string; icon: ReactNode; body: string }[] = [
  {
    title: "Audience Reach",
    icon: svg(
      <>
        <circle cx="15" cy="13" r="5" />
        <path d="M5 30v-2.5a8 8 0 0 1 8-8h4a8 8 0 0 1 8 8V30" />
        <circle cx="28.5" cy="15" r="4" />
        <path d="M27 21.5h2.5a6.5 6.5 0 0 1 6.5 6.5v2" />
      </>,
    ),
    body: "Put your brand in front of real audiences at live events.",
  },
  { title: "Research", icon: "◉", body: "Gather valuable consumer feedback through tailored research surveys." },
  { title: "Engagement", icon: "◎", body: "Encourage meaningful participation by offering audiences tangible benefits." },
  {
    title: "Brand Awareness",
    icon: svg(
      <>
        <path d="M8 18v5a3 3 0 0 0 3 3h4l15 5V10l-15 5h-4a3 3 0 0 0-3 3Z" />
        <path d="m15 26 2 7h5l-2-5.3" />
      </>,
    ),
    body: "Increase brand visibility through measurable, branded campaign touchpoints.",
  },
  { title: "Emotional Connection", icon: "♡", body: "Connect your brand with positive live-event experiences that audiences value." },
  {
    title: "Audience Insights",
    icon: svg(
      <>
        <path d="M9 31v-7M16 31V19M23 31V14M30 31V9" />
        <path d="m8 18 7-7 6 5L32 5" />
      </>,
    ),
    body: "Uncover audience opinions, preferences and feedback to inform better decisions.",
  },
];

const PURPOSE = [
  { color: "var(--color-les-teal)", title: "Brands Gain Insight", body: "Connect with relevant audiences and gain a better understanding of their awareness, preferences, opinions and perceptions through meaningful research." },
  { color: "var(--color-les-lime)", title: "Audiences Gain Value", body: "Share your views, take part in engaging brand campaigns and enjoy access to event-ticket discounts or other approved benefits." },
  { color: "var(--color-les-coral)", title: "Artists & Events Gain Support", body: "Bring new opportunities for audience engagement and provide valuable incentives, with any additional support agreed as part of the campaign arrangements." },
];

export default async function BrandsPage() {
  const supabase = await createClient();
  // Active packages are publicly readable; never select the margin.
  const { data } = await supabase
    .from("campaign_packages")
    .select("slug, name, description, participant_count, price_gbp, is_custom_price, min_price_gbp")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  const packages = (data ?? []) as Pkg[];
  const fixed = packages.filter((p) => !p.is_custom_price && p.price_gbp != null);
  const custom = packages.find((p) => p.is_custom_price);
  const surveyImage = placeholderForCategory("music");

  return (
    <div className="overflow-x-hidden">
      {/* Hero */}
      <section className="br-wedge-down relative flex min-h-[90vh] flex-col justify-center overflow-hidden bg-[var(--color-les-lime)] px-5 pb-[180px] pt-24 md:px-10 md:pt-[120px]">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute left-[-2%] top-[10%] select-none whitespace-nowrap leading-none text-[var(--color-les-ink)]/[0.08]"
          style={{ fontSize: "clamp(120px, 22vw, 320px)" }}
        >
          BRANDS
        </p>
        <div className="relative z-10 mx-auto w-full max-w-[1200px]">
          <div className="mb-6 flex items-center gap-3">
            <span aria-hidden className="h-[2px] w-8 shrink-0 bg-[var(--color-les-ink)]" />
            <p className="br-eyebrow text-[var(--color-les-ink)]">More than market research</p>
          </div>
          <h1 className="leading-[0.92] text-[var(--color-les-ink)]" style={{ fontSize: "clamp(56px, 9vw, 128px)" }}>
            Your Brand
            <br />
            Can Help
            <br />
            <span className="relative inline-block">
              Power Live
              <span aria-hidden className="absolute -bottom-2 left-0 right-0 h-[6px] rounded bg-[var(--color-les-ink)]/20" />
            </span>
            <br />
            Experiences.
          </h1>
          <p className="mt-10 max-w-[640px] text-[17px] leading-[1.6] text-[var(--color-les-ink)] md:text-[18px]">
            When a brand works with Live En Synergy, its campaign goes beyond audience insight, contributing to the
            live-event ecosystem and creating real engagement around participating events.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a
              href="#packages"
              className="inline-flex h-[52px] items-center rounded-[8px] bg-[var(--color-les-ink)] px-8 text-[13px] font-bold text-[var(--color-les-lime)] transition-colors hover:bg-[#1a2e1b]"
            >
              EXPLORE PACKAGES&nbsp;&nbsp;→
            </a>
            <a
              href="#journey"
              className="inline-flex h-[52px] items-center rounded-[8px] border border-[var(--color-les-ink)] px-8 text-[13px] font-bold text-[var(--color-les-ink)] transition-colors hover:bg-[var(--color-les-ink)]/10"
            >
              HOW IT WORKS
            </a>
          </div>
        </div>
        <div aria-hidden className="absolute bottom-[15%] right-10 hidden h-[120px] w-[120px] items-center justify-center rounded-full border-2 border-[var(--color-les-ink)]/30 lg:flex">
          <p className="les-poster text-center text-[13px] leading-tight text-[var(--color-les-ink)]">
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
            <p className="br-eyebrow text-[var(--color-les-lime)]">Your campaign can</p>
            <div aria-hidden className="h-px flex-1 bg-[var(--color-les-line)]" />
          </div>
          <div className="grid grid-cols-1 gap-px bg-[var(--color-les-line)] md:grid-cols-2 lg:grid-cols-4">
            {CAN_DO.map(({ title, num, body }) => (
              <article
                key={title}
                className="group relative isolate flex min-h-[340px] flex-col gap-5 overflow-hidden bg-[var(--color-les-ink)] p-8 transition-[transform,background-color,box-shadow] duration-300 hover:z-10 hover:-translate-y-2 hover:bg-[var(--color-les-panel)] hover:shadow-[0_24px_60px_rgba(0,0,0,0.45)] motion-reduce:hover:translate-y-0"
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-[var(--color-les-lime)] transition-transform duration-500 group-hover:scale-x-100" />
                <span
                  aria-hidden
                  className="absolute -right-16 -top-16 size-44 rounded-full border border-[var(--color-les-lime)]/10 bg-[var(--color-les-lime)]/[0.02] transition-all duration-500 group-hover:scale-125 group-hover:border-[var(--color-les-lime)]/25 group-hover:bg-[var(--color-les-lime)]/[0.05]"
                />
                <p
                  aria-hidden
                  className="les-poster relative text-[56px] leading-none tracking-[-0.04em] text-[var(--color-les-line)] transition-[color,transform] duration-300 group-hover:-translate-y-1 group-hover:text-[var(--color-les-lime)] lg:text-[64px]"
                >
                  {num}
                </p>
                <h2 className="les-poster relative text-[48px] leading-none text-[var(--color-les-lime)] transition-transform duration-300 group-hover:translate-x-1">
                  {title}
                </h2>
                <p className="relative mt-auto text-[14px] leading-[1.6] text-[var(--color-les-muted)]">{body}</p>
                <div aria-hidden className="relative flex items-center gap-3 text-[var(--color-les-line)] transition-colors duration-300 group-hover:text-[var(--color-les-lime)]">
                  <span className="h-px w-8 bg-current transition-all duration-300 group-hover:w-14" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* More than a survey */}
      <section className="br-wedge-up relative overflow-hidden bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto grid max-w-[1200px] items-center gap-16 lg:grid-cols-2">
          <div className="flex flex-col gap-8">
            <p className="br-eyebrow text-[var(--color-les-coral)]">The campaign experience</p>
            <h2 className="les-poster leading-[0.95] text-[var(--color-les-cream)]" style={{ fontSize: "clamp(48px, 6vw, 64px)" }}>
              More
              <br />
              Than a
              <br />
              Survey.
            </h2>
            <p className="text-[17px] leading-[1.7] text-[var(--color-les-muted)]">
              Every campaign brings together meaningful research and brand storytelling in one engaging audience
              experience. Your brand comes to life through a custom-designed survey featuring your logo, tagline, images
              and video, creating an opportunity to connect with audiences while gathering valuable feedback.
            </p>
            <div className="border-l-2 border-[var(--color-les-lime)] pl-5">
              <p className="text-[15px] leading-[1.7] text-[var(--color-les-cream)]">
                Eligible audiences may receive event ticket discounts or other approved benefits, in accordance with the
                applicable campaign terms.
              </p>
            </div>
          </div>
          {/* Illustrative survey card — decorative, not a working form. */}
          <div className="relative mr-4 mb-4" aria-hidden>
            <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-[20px] bg-[var(--color-les-line)]" />
            <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-[20px] bg-[#1a3020]" />
            <div className="relative flex flex-col gap-5 rounded-[20px] bg-[var(--color-les-cream)] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <p className="text-[10px] tracking-widest text-[var(--color-les-ink)]">ILLUSTRATIVE SURVEY EXPERIENCE</p>
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={`h-2 w-2 rounded-full ${i === 0 ? "bg-[var(--color-les-ink)]" : "bg-[var(--color-les-ink)]/20"}`} />
                  ))}
                </div>
              </div>
              <p className="les-poster text-[20px] text-[var(--color-les-ink)]">ABC / YOUR BRAND</p>
              <div className="relative h-[160px] overflow-hidden rounded-[12px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" src={surveyImage} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-les-ink)]/40 to-transparent" />
              </div>
              <p className="les-poster text-[28px] leading-tight text-[var(--color-les-ink)]">Tell us what matters to you.</p>
              <p className="text-[15px] text-[var(--color-les-ink)]">What matters most when choosing a new product?</p>
              {["Quality and performance", "Value for money", "Brand values"].map((a, i) => (
                <p
                  key={a}
                  className={`rounded-[8px] border px-4 py-3 text-[14px] ${
                    i === 0
                      ? "border-[var(--color-les-ink)] bg-[var(--color-les-ink)] text-[var(--color-les-lime)]"
                      : "border-[var(--color-les-ink)]/20 text-[var(--color-les-ink)]"
                  }`}
                >
                  {i === 0 ? "●" : "○"}&nbsp;&nbsp;{a}
                </p>
              ))}
              <p className="flex h-[48px] items-center justify-center rounded-[8px] bg-[var(--color-les-lime)] text-[12px] font-bold text-[var(--color-les-ink)]">
                NEXT&nbsp;&nbsp;→
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Campaign journey */}
      <section id="journey" className="relative scroll-mt-20 overflow-hidden px-5 py-32 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 8% 35%, rgba(212,240,64,0.08), transparent 28%), radial-gradient(circle at 92% 70%, rgba(45,212,191,0.06), transparent 25%)",
          }}
        />
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute -right-6 top-8 select-none leading-none text-[var(--color-les-cream)]/[0.025]"
          style={{ fontSize: "clamp(120px, 20vw, 300px)" }}
        >
          JOURNEY
        </p>
        <BrandJourney />
      </section>

      {/* What your campaign delivers */}
      <section className="br-wedge-down bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="br-eyebrow mb-8 text-[var(--color-les-ink)]">A more meaningful way to connect</p>
          <h2 className="les-poster mb-16 leading-tight text-[var(--color-les-ink)]" style={{ fontSize: "clamp(44px, 6vw, 64px)" }}>
            From Audience
            <br />
            Participation to
            <br />
            Useful Insight.
          </h2>
          <div className="grid grid-cols-1 gap-px bg-[var(--color-les-ink)]/20 sm:grid-cols-2">
            {DELIVERS.map(({ title, icon, body }) => (
              <div key={title} className="group flex flex-col gap-4 bg-[var(--color-les-lime)] p-8 md:p-10">
                <div aria-hidden className="text-[40px] leading-none text-[var(--color-les-ink)]/30 transition-colors group-hover:text-[var(--color-les-ink)]/60">
                  {icon}
                </div>
                <h3 className="les-poster text-[32px] leading-tight text-[var(--color-les-ink)] md:text-[36px]">{title}</h3>
                <p className="text-[15px] leading-[1.7] text-[var(--color-les-ink)]/70">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our bigger purpose */}
      <section className="br-wedge-up bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="br-eyebrow mb-8 text-[var(--color-les-coral)]">Our bigger purpose</p>
          <div className="grid gap-16 lg:grid-cols-2">
            <div>
              <h2 className="les-poster leading-[0.92] text-[var(--color-les-cream)]" style={{ fontSize: "clamp(52px, 7vw, 72px)" }}>
                More
                <br />
                engagement.
                <br />
                More
                <br />
                experiences.
                <br />
                More
                <br />
                live events.
              </h2>
              <p className="mt-8 max-w-[460px] text-[16px] leading-[1.7] text-[var(--color-les-muted)]">
                Our goal is to create more reasons for people to discover, engage with and attend live events. Live En
                Synergy brings together insights for brands, audience participation and campaign incentives to create
                value around the experiences people care about.
              </p>
            </div>
            <div className="flex flex-col justify-center gap-6">
              {PURPOSE.map(({ color, title, body }) => (
                <div key={title} className="relative border-l-2 pl-6 transition-all hover:pl-8" style={{ borderColor: color }}>
                  <h3 className="les-poster mb-2 text-[26px] leading-tight" style={{ color }}>
                    {title}
                  </h3>
                  <p className="text-[14px] leading-[1.6] text-[var(--color-les-muted)]">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Packages — prices and participant counts from campaign_packages */}
      <section id="packages" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="br-eyebrow mb-4 text-[var(--color-les-lime)]">Your campaign starts here</p>
          <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
            <h2 className="les-poster leading-tight text-[var(--color-les-cream)]" style={{ fontSize: "clamp(40px, 6vw, 80px)" }}>
              Find Your
              <br />
              Campaign Fit.
            </h2>
            <p className="max-w-[420px] text-[16px] leading-[1.7] text-[var(--color-les-muted)]">
              Research packages designed around your objectives and the scale of your campaign.
            </p>
          </div>

          {fixed.length > 0 && (
            <div className="mb-6 grid gap-6 md:grid-cols-3">
              {fixed.map((p) => {
                const extra = PACKAGE_EXTRAS[p.slug];
                const accent = extra?.accent ?? "var(--color-les-lime)";
                const features = [
                  p.participant_count ? `${p.participant_count} estimated participants` : null,
                  extra?.questions ?? null,
                  "Survey hosting and campaign management",
                  extra?.events ?? null,
                  "Audience insights",
                  "Campaign report",
                ].filter((f): f is string => !!f);
                return (
                  <div
                    key={p.slug}
                    className="br-pkg flex flex-col gap-6 rounded-[16px] bg-[var(--color-les-panel)] p-8"
                    style={{ ["--br-accent" as string]: accent }}
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="text-[11px] font-normal uppercase tracking-widest" style={{ color: accent }}>
                        {p.name}
                      </h3>
                      <span
                        aria-hidden
                        className="br-pkg-arrow flex h-8 w-8 items-center justify-center rounded-full text-[14px]"
                      >
                        →
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <p className="les-poster leading-none text-[var(--color-les-cream)]" style={{ fontSize: "clamp(56px, 6vw, 72px)" }}>
                        {gbp(p.price_gbp!)}
                      </p>
                      <p className="text-[12px] leading-none tracking-wider text-[var(--color-les-muted)]">+VAT</p>
                    </div>
                    <ul className="flex flex-1 flex-col gap-2">
                      {features.map((f) => (
                        <li key={f} className="flex items-center gap-3 text-[14px] text-[var(--color-les-muted)]">
                          <span aria-hidden className="h-1 w-1 shrink-0 rounded-full" style={{ background: accent }} />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/auth/sign-up?role=brand"
                      className="br-pkg-cta flex h-[48px] items-center justify-center rounded-[8px] text-[13px] font-bold uppercase"
                    >
                      Explore {p.name}&nbsp;&nbsp;→
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {custom && (
            <div className="relative overflow-hidden rounded-[16px] border border-[var(--color-les-line)] bg-[var(--color-les-panel)]">
              <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[var(--color-les-lime)]" />
              <div className="flex flex-wrap items-center justify-between gap-8 px-8 py-8 md:px-10">
                <div>
                  <h3 className="mb-2 text-[11px] font-normal tracking-widest text-[var(--color-les-lime)]">ENTERPRISE</h3>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <p className="les-poster text-[48px] leading-none text-[var(--color-les-cream)]">
                      {custom.min_price_gbp ? `From ${gbp(custom.min_price_gbp)}` : "Bespoke"}
                    </p>
                    {custom.min_price_gbp ? (
                      <p className="text-[12px] leading-none tracking-wider text-[var(--color-les-muted)]">+VAT</p>
                    ) : null}
                  </div>
                </div>
                <p className="max-w-[400px] flex-1 basis-[260px] text-[15px] leading-[1.7] text-[var(--color-les-muted)]">
                  {custom.min_price_gbp ? `Custom campaigns from ${gbp(custom.min_price_gbp)}, or a` : "A"} bespoke brief
                  tailored to your research needs. Contact Live En Synergy to discuss scope.
                </p>
                <Link
                  href="/contact?subject=Enterprise%20campaign"
                  className="inline-flex h-[52px] items-center whitespace-nowrap rounded-[8px] border border-[var(--color-les-line)] bg-[var(--color-les-ink)] px-8 text-[13px] font-bold text-[var(--color-les-cream)] transition-colors hover:border-[var(--color-les-lime)] hover:text-[var(--color-les-lime)]"
                >
                  DISCUSS A CAMPAIGN&nbsp;&nbsp;→
                </Link>
              </div>
            </div>
          )}
          <p className="mt-6 text-[13px] text-[var(--color-les-muted)]">
            <Link href="/packages" className="underline decoration-[var(--color-les-line)] underline-offset-4 transition-colors hover:text-[var(--color-les-lime)]">
              Compare all packages in detail →
            </Link>
          </p>
        </div>
      </section>

      <FinalCta />
    </div>
  );
}
