import Link from "next/link";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { placeholderForCategory } from "@/lib/event-images";
import { getSitePackages, PACKAGE_DETAILS, gbp, type SitePackage } from "@/lib/site-packages";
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
 * "For brands" — ported class-for-class from the client's Figma Make export
 * (Figma/Figma/Brands Page/src - Brands Page/BrandsPage.tsx, Dec 2026): the
 * design's own hex colours, sizes and spacing, scoped to this page. What stays
 * ours: the site header/footer (layout), real links, and the package prices /
 * participant counts, which come from campaign_packages (getSitePackages) so
 * the page can't disagree with what a brand is invoiced.
 */

// The design's hex for each package accent (same values as the les tokens).
const ACCENT_HEX: Record<string, string> = { starter: "#d4f040", growth: "#ff3c5a", premium: "#55d7bd" };

/** The feature list in the wording of the Brands design (the Packages page has its own). */
function brandsPageFeatures(p: SitePackage): string[] {
  const d = PACKAGE_DETAILS[p.slug];
  return [
    p.participant_count ? `${p.participant_count} estimated participants` : null,
    d ? `${d.preQuestions} pre-event survey questions${d.postQuestions ? `, ${d.postQuestions} post-event` : ""}` : null,
    "Survey hosting and campaign management",
    d?.events ?? null,
    "Audience insights",
    "Campaign report",
  ].filter((f): f is string => !!f);
}

// 4 words × 6: the track slides by half its width, so the loop is seamless
// (the design's 12 items left a gap at 1440px); 36s keeps the design's speed.
const MARQUEE_WORDS = ["REACH", "ENGAGE", "UNDERSTAND", "SUPPORT"];
const MARQUEE_ITEMS = Array.from({ length: 6 }, () => MARQUEE_WORDS).flat();

const CAN_DO = [
  { title: "Reach", num: "01", body: "Connect your brand with relevant live-event audiences through participating artists and event organisers." },
  { title: "Engage", num: "02", body: "Bring your brand into the audience experience through a thoughtfully designed survey featuring\u00a0\u00a0brand identity and campaign content" },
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
  { color: "#55d7bd", title: "Brands Gain Insight", body: "Connect with relevant audiences and gain a better understanding of their awareness, preferences, opinions and perceptions through meaningful research." },
  { color: "#d4f040", title: "Audiences Gain Value", body: "Share your views, take part in engaging brand campaigns and enjoy access to event-ticket discounts or other approved benefits." },
  { color: "#ff3c5a", title: "Artists & Events Gain Support", body: "Bring new opportunities for audience engagement and provide valuable incentives, with any additional support agreed as part of the campaign arrangements." },
];

const EYEBROW = "font-black text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] tracking-[calc((min(3.84px,var(--les-knee,9999px))_+_max(3.84px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-[calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]";

export default async function BrandsPage() {
  const supabase = await createClient();
  const { fixed, custom } = await getSitePackages(supabase);
  const surveyImage = placeholderForCategory("music");

  return (
    <div className="les-design w-full overflow-x-hidden bg-[#080e09]">
      {/* ── HERO ── */}
      <section className="br-wedge-down relative flex min-h-[90vh] flex-col justify-center overflow-hidden bg-[#d4f040] px-10 pb-[180px] pt-[140px] lg:pb-[136px] lg:pt-[88px]">
        <p
          aria-hidden
          className="pointer-events-none absolute select-none font-poster font-black leading-none text-[#080e09]/8"
          style={{ fontSize: "calc((min(clamp(120px, 22vw, 320px),var(--les-knee,9999px)) + max(clamp(120px, 22vw, 320px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))", top: "10%", left: "-2%", whiteSpace: "nowrap" }}
        >
          BRANDS
        </p>
        <div className="relative z-10 mx-auto w-full max-w-[1200px]">
          <div className="mb-6 flex items-start gap-6">
            <div className="flex items-center gap-3">
              <div aria-hidden className="h-[2px] w-8 bg-[#080e09]" />
              <p className={`${EYEBROW} uppercase text-[#080e09]`}>More than market research</p>
            </div>
          </div>
          <h1 className="font-poster font-black leading-[0.92] text-[#080e09]" style={{ fontSize: "calc((min(clamp(56px, 9vw, 128px),var(--les-knee,9999px)) + max(clamp(56px, 9vw, 128px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
            Your Brand
            <br />
            Can Help
            <br />
            <span className="relative inline-block">
              Power Live
              <span aria-hidden className="absolute -bottom-2 left-0 right-0 h-[6px] rounded bg-[#080e09]/20" />
            </span>
            <br />
            Experiences.
          </h1>
          <div className="mt-10 flex max-w-[640px] flex-col gap-4 lg:mt-8">
            <p className="text-[length:calc((min(18px,var(--les-knee,9999px))_+_max(18px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#080e09]">
              When a brand works with Live En Synergy, its campaign goes beyond audience insight, contributing to the
              live-event ecosystem and creating real engagement around participating events.
            </p>
          </div>
          <div className="mt-10 flex flex-wrap gap-4 lg:mt-8">
            <a
              href="#packages"
              className="inline-flex h-[52px] items-center rounded-[8px] bg-[#080e09] px-8 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#d4f040] transition-colors hover:bg-[#1a2e1b]"
            >
              EXPLORE PACKAGES →
            </a>
            <a
              href="#journey"
              className="inline-flex h-[52px] items-center rounded-[8px] border border-[#080e09] px-8 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#080e09] transition-colors hover:bg-[#080e09]/10"
            >
              HOW IT WORKS
            </a>
          </div>
        </div>
        <div aria-hidden className="absolute bottom-[15%] right-10 hidden flex-col items-end gap-2 lg:flex">
          <div className="flex h-[120px] w-[120px] items-center justify-center rounded-full border-2 border-[#080e09]/30">
            <p className="text-center font-poster text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight text-[#080e09]">
              FOR
              <br />
              BRANDS
            </p>
          </div>
        </div>
      </section>

      {/* ── MARQUEE ── */}
      <div aria-hidden className="overflow-hidden border-y border-[#2e4028] bg-[#080e09] py-4">
        <div className="br-marquee-track flex gap-0 whitespace-nowrap" style={{ width: "max-content" }}>
          {MARQUEE_ITEMS.map((item, i) => (
            <span key={i} className="inline-flex items-center gap-6 px-6">
              <span className="font-poster text-[length:calc((min(48px,var(--les-knee,9999px))_+_max(48px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#2e4028]">{item}</span>
              <span className="text-[length:calc((min(32px,var(--les-knee,9999px))_+_max(32px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[#d4f040]">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── WHAT YOUR CAMPAIGN CAN DO ── */}
      <section className="bg-[#080e09] px-10 py-24">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-16 flex items-baseline gap-4">
            <p className={`${EYEBROW} text-[#d4f040]`}>YOUR CAMPAIGN CAN</p>
            <div aria-hidden className="h-[1px] flex-1 bg-[#2e4028]" />
          </div>
          <div className="grid grid-cols-1 gap-px bg-[#2e4028] md:grid-cols-2 lg:grid-cols-4">
            {CAN_DO.map(({ title, num, body }) => (
              <article
                key={title}
                className="group relative isolate flex min-h-[340px] flex-col gap-5 overflow-hidden bg-[#080e09] p-8 transition-[transform,background-color,box-shadow] duration-300 hover:z-10 hover:-translate-y-2 hover:bg-[#101b11] hover:shadow-[0_24px_60px_rgba(0,0,0,0.45)] motion-reduce:hover:translate-y-0"
              >
                <div aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-[#d4f040] transition-transform duration-500 group-hover:scale-x-100" />
                <div
                  aria-hidden
                  className="absolute -right-16 -top-16 size-44 rounded-full border border-[#d4f040]/10 bg-[#d4f040]/[0.02] transition-all duration-500 group-hover:scale-125 group-hover:border-[#d4f040]/25 group-hover:bg-[#d4f040]/[0.05]"
                />
                <div className="relative flex items-start justify-between gap-4">
                  <p
                    aria-hidden
                    className="font-poster text-[length:calc((min(56px,var(--les-knee,9999px))_+_max(56px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none tracking-[-0.04em] text-[#2e4028] transition-[color,transform] duration-300 group-hover:-translate-y-1 group-hover:text-[#d4f040] lg:text-[length:calc((min(64px,var(--les-knee,9999px))_+_max(64px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]"
                  >
                    {num}
                  </p>
                </div>
                <h2 className="relative font-poster text-[length:calc((min(48px,var(--les-knee,9999px))_+_max(48px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#d4f040] transition-transform duration-300 group-hover:translate-x-1">
                  {title}
                </h2>
                <p className="relative mt-auto text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">{body}</p>
                <div aria-hidden className="relative flex items-center gap-3 text-[#2e4028] transition-colors duration-300 group-hover:text-[#d4f040]">
                  <span className="h-px w-8 bg-current transition-all duration-300 group-hover:w-14" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── MORE THAN A SURVEY ── */}
      <section className="br-wedge-up relative overflow-hidden bg-[#101b11] px-10 py-32 lg:py-20">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <div className="flex flex-col gap-8">
              <p className={`${EYEBROW} text-[#ff3c5a]`}>THE CAMPAIGN EXPERIENCE</p>
              <h2 className="font-poster font-black leading-[0.95] text-[#f2efe4]" style={{ fontSize: "calc((min(64px,var(--les-knee,9999px)) + max(64px - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
                More
                <br />
                Than a
                <br />
                Survey.
              </h2>
              <p className="text-[length:calc((min(17px,var(--les-knee,9999px))_+_max(17px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#a7b2a2]">
                Every campaign brings together meaningful research and brand storytelling in one engaging audience
                experience. Your brand comes to life through a custom-designed survey featuring your logo, tagline,
                images and video, creating an opportunity to connect with audiences while gathering valuable feedback.
              </p>
              <div className="border-l-2 border-[#d4f040] pl-5">
                <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#f2efe4]">
                  Eligible audiences may receive event ticket discounts or other approved benefits, in accordance with
                  the applicable campaign terms.
                </p>
              </div>
            </div>
            {/* Illustrative survey card — a picture of the experience, not a working form. */}
            <div className="relative">
              <div aria-hidden className="absolute inset-0 translate-x-4 translate-y-4 rounded-[20px] bg-[#2e4028]" />
              <div aria-hidden className="absolute inset-0 translate-x-2 translate-y-2 rounded-[20px] bg-[#1a3020]" />
              <div className="relative flex flex-col gap-5 rounded-[20px] bg-[#f2efe4] p-8 lg:gap-4 lg:p-7">
                <div className="flex items-center justify-between">
                  <p className="text-[length:calc((min(10px,var(--les-knee,9999px))_+_max(10px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal tracking-widest text-[#080e09]">ILLUSTRATIVE SURVEY EXPERIENCE</p>
                  <div aria-hidden className="flex gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className={`h-2 w-2 rounded-full ${i === 0 ? "bg-[#080e09]" : "bg-[#080e09]/20"}`} />
                    ))}
                  </div>
                </div>
                <p className="font-poster text-[length:calc((min(20px,var(--les-knee,9999px))_+_max(20px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black text-[#080e09]">ABC / YOUR BRAND</p>
                <div className="relative h-[160px] overflow-hidden rounded-[12px] lg:h-[130px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="Live concert crowd" className="h-full w-full object-cover" src={surveyImage} />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#080e09]/40 to-transparent" />
                </div>
                <p className="font-poster text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight text-[#080e09]">Tell us what matters to you.</p>
                <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal text-[#080e09]">What matters most when choosing a new product?</p>
                {["Quality and performance", "Value for money", "Brand values"].map((a, i) => (
                  <div
                    key={a}
                    className={`rounded-[8px] border px-4 py-3 lg:py-2.5 ${i === 0 ? "border-[#080e09] bg-[#080e09]" : "border-[#080e09]/20 bg-transparent"}`}
                  >
                    <p className="text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal" style={{ color: i === 0 ? "#d4f040" : "#080e09" }}>
                      {i === 0 ? "●" : "○"} {a}
                    </p>
                  </div>
                ))}
                <div className="flex h-[48px] items-center justify-center rounded-[8px] bg-[#d4f040] text-[length:calc((min(12px,var(--les-knee,9999px))_+_max(12px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#080e09]">
                  NEXT →
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CAMPAIGN JOURNEY ── */}
      <section id="journey" className="relative scroll-mt-20 overflow-hidden bg-[#080e09] px-10 py-32 lg:py-20">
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
          className="pointer-events-none absolute -right-6 top-8 select-none font-poster font-black leading-none text-[#f2efe4]/[0.025]"
          style={{ fontSize: "calc((min(clamp(120px, 20vw, 300px),var(--les-knee,9999px)) + max(clamp(120px, 20vw, 300px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}
        >
          JOURNEY
        </p>
        <BrandJourney />
      </section>

      {/* ── WHAT YOUR CAMPAIGN DELIVERS ── */}
      <section className="br-wedge-down bg-[#d4f040] px-10 py-24 lg:pb-24 lg:pt-16">
        <div className="mx-auto max-w-[1200px]">
          <p className={`${EYEBROW} mb-8 text-[#080e09] lg:mb-6`}>A MORE MEANINGFUL WAY TO CONNECT</p>
          <h2 className="mb-16 font-poster font-black leading-tight text-[#080e09] lg:mb-10" style={{ fontSize: "calc((min(64px,var(--les-knee,9999px)) + max(64px - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
            From Audience
            <br />
            Participation to
            <br />
            Useful Insight.
          </h2>
          <div className="grid grid-cols-1 gap-px bg-[#080e09]/20 sm:grid-cols-2 lg:grid-cols-3">
            {DELIVERS.map(({ title, icon, body }) => (
              <div key={title} className="group flex flex-col gap-4 bg-[#d4f040] p-10 lg:gap-3 lg:p-8">
                <div aria-hidden className="text-[length:calc((min(40px,var(--les-knee,9999px))_+_max(40px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[#080e09]/30 transition-colors group-hover:text-[#080e09]/60">
                  {icon}
                </div>
                <h3 className="font-poster text-[length:calc((min(36px,var(--les-knee,9999px))_+_max(36px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight text-[#080e09]">{title}</h3>
                <p className="text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#080e09]/70">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── OUR BIGGER PURPOSE ── */}
      <section className="br-wedge-up bg-[#101b11] px-10 py-32">
        <div className="mx-auto max-w-[1200px]">
          <p className={`${EYEBROW} mb-8 text-[#ff3c5a]`}>OUR BIGGER PURPOSE</p>
          <div className="grid gap-16 lg:grid-cols-[1fr_1fr]">
            <div>
              <h2 className="font-poster font-black leading-[0.92] text-[#f2efe4]" style={{ fontSize: "calc((min(72px,var(--les-knee,9999px)) + max(72px - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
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
              <p className="mt-8 max-w-[460px] text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#a7b2a2]">
                Our goal is to create more reasons for people to discover, engage with and attend live events. Live En
                Synergy brings together insights for brands, audience participation and campaign incentives to create
                value around the experiences people care about.
              </p>
            </div>
            <div className="flex flex-col justify-center gap-6">
              {PURPOSE.map(({ color, title, body }) => (
                <div key={title} className="group relative border-l-2 pl-6 transition-all hover:pl-8" style={{ borderColor: color }}>
                  <h3 className="mb-2 font-poster text-[length:calc((min(26px,var(--les-knee,9999px))_+_max(26px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-tight" style={{ color }}>
                    {title}
                  </h3>
                  <p className="text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.6] text-[#a7b2a2]">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── BRAND PACKAGES — prices and participant counts from campaign_packages ── */}
      <section id="packages" className="scroll-mt-20 bg-[#080e09] px-10 py-24 lg:py-14">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-4 flex items-baseline gap-4 lg:mb-3">
            <p className={`${EYEBROW} text-[#d4f040]`}>YOUR CAMPAIGN STARTS HERE</p>
          </div>
          <div className="mb-16 flex flex-wrap items-end justify-between gap-6 lg:mb-10">
            <h2 className="font-poster font-black leading-tight text-[#f2efe4]" style={{ fontSize: "calc((min(clamp(40px, 6vw, 80px),var(--les-knee,9999px)) + max(clamp(40px, 6vw, 80px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
              Find Your
              <br />
              Campaign Fit.
            </h2>
            <p className="max-w-[420px] text-[length:calc((min(16px,var(--les-knee,9999px))_+_max(16px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#a7b2a2]">
              Research packages designed around your objectives and the scale of your campaign.
            </p>
          </div>

          {fixed.length > 0 && (
            <div className="mb-6 grid gap-6 md:grid-cols-3 lg:mb-5">
              {fixed.map((p) => {
                const accent = ACCENT_HEX[p.slug] ?? "#d4f040";
                const tier = p.name.toUpperCase();
                return (
                  <div
                    key={p.slug}
                    className="br-pkg flex flex-col gap-6 rounded-[16px] bg-[#101b11] p-8 lg:gap-4 lg:p-7"
                    style={{ ["--br-accent" as string]: accent }}
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal tracking-widest" style={{ color: accent }}>
                        {tier}
                      </h3>
                      <div aria-hidden className="br-pkg-arrow flex h-8 w-8 items-center justify-center rounded-full text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]">
                        →
                      </div>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="font-poster font-black leading-none text-[#f2efe4]" style={{ fontSize: "calc((min(72px,var(--les-knee,9999px)) + max(72px - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
                        {gbp(p.price_gbp!)}
                      </p>
                      <p className="text-[length:calc((min(12px,var(--les-knee,9999px))_+_max(12px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-none tracking-wider text-[#a7b2a2]">+VAT</p>
                    </div>
                    <ul className="flex flex-1 flex-col gap-2 lg:gap-1.5">
                      {brandsPageFeatures(p).map((f) => (
                        <li key={f} className="flex items-center gap-3">
                          <div aria-hidden className="h-1 w-1 shrink-0 rounded-full" style={{ background: accent }} />
                          <p className="text-[length:calc((min(14px,var(--les-knee,9999px))_+_max(14px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal text-[#a7b2a2]">{f}</p>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/auth/sign-up?role=brand"
                      className="br-pkg-cta flex h-[48px] items-center justify-center rounded-[8px] text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold"
                    >
                      EXPLORE {tier} →
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {custom && (
            <div className="relative overflow-hidden rounded-[16px] border border-[#2e4028] bg-[#101b11]">
              <div aria-hidden className="absolute bottom-0 left-0 top-0 w-1 bg-[#d4f040]" />
              <div className="flex flex-wrap items-center justify-between gap-8 px-7 py-8 sm:px-10 lg:py-6">
                <div>
                  <h3 className="mb-2 text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal tracking-widest text-[#d4f040]">ENTERPRISE</h3>
                  <div className="flex items-baseline gap-2">
                    <p className="font-poster text-[length:calc((min(48px,var(--les-knee,9999px))_+_max(48px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-black leading-none text-[#f2efe4]">
                      {custom.min_price_gbp ? `From ${gbp(custom.min_price_gbp)}` : "Bespoke"}
                    </p>
                    {custom.min_price_gbp ? (
                      <p className="text-[length:calc((min(12px,var(--les-knee,9999px))_+_max(12px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-none tracking-wider text-[#a7b2a2]">+VAT</p>
                    ) : null}
                  </div>
                </div>
                <p className="max-w-[400px] flex-1 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#a7b2a2]">
                  {custom.min_price_gbp ? `Custom campaigns from ${gbp(custom.min_price_gbp)}, or a` : "A"} bespoke
                  brief tailored to your research needs. Contact Live En Synergy to discuss scope.
                </p>
                <Link
                  href="/contact?subject=Enterprise%20campaign"
                  className="inline-flex h-[52px] items-center whitespace-nowrap rounded-[8px] border border-[#2e4028] bg-[#080e09] px-8 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#f2efe4] transition-colors hover:border-[#d4f040] hover:text-[#d4f040]"
                >
                  DISCUSS A CAMPAIGN →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── FINAL CTA — full-bleed lime (the design's own, not <FinalCta>) ── */}
      <section className="relative overflow-hidden bg-[#d4f040] px-10 py-28">
        <p
          aria-hidden
          className="pointer-events-none absolute bottom-0 right-0 select-none font-poster font-black leading-none text-[#080e09]/5"
          style={{ fontSize: "calc((min(clamp(80px, 18vw, 260px),var(--les-knee,9999px)) + max(clamp(80px, 18vw, 260px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))", lineHeight: 0.85 }}
        >
          LES
        </p>
        <div className="relative z-10 mx-auto max-w-[1200px]">
          <p className={`${EYEBROW} mb-8 text-[#080e09]`}>BRANDS · ARTISTS &amp; ORGANISERS · AUDIENCES</p>
          <h2 className="mb-10 font-poster font-black leading-[0.92] text-[#080e09]" style={{ fontSize: "calc((min(clamp(56px, 10vw, 120px),var(--les-knee,9999px)) + max(clamp(56px, 10vw, 120px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}>
            Be Part of
            <br />
            the Synergy.
          </h2>
          <p className="mb-10 max-w-[600px] text-[length:calc((min(18px,var(--les-knee,9999px))_+_max(18px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-normal leading-[1.7] text-[#080e09]">
            Build a campaign, become an event partner or explore opportunities to share your views and access ticket
            discounts.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/auth/sign-up?role=brand"
              className="inline-flex h-[52px] items-center rounded-[8px] bg-[#080e09] px-8 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#d4f040] transition-colors hover:bg-[#1a2e1b]"
            >
              BUILD A CAMPAIGN →
            </Link>
            <Link
              href="/auth/sign-up?role=artist"
              className="inline-flex h-[52px] items-center rounded-[8px] border-2 border-[#080e09] px-8 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#080e09] transition-colors hover:bg-[#080e09]/10"
            >
              BECOME AN EVENT PARTNER →
            </Link>
            <Link
              href="/events"
              className="inline-flex h-[52px] items-center rounded-[8px] border-2 border-[#080e09] px-8 text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold text-[#080e09] transition-colors hover:bg-[#080e09]/10"
            >
              EXPLORE CAMPAIGNS →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
