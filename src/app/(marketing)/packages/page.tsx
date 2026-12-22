import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CampaignElements } from "./CampaignElements";
import {
  ChoosePackageButton,
  IfPackageSelected,
  PackageSelectionProvider,
  SelectablePackageCard,
  SelectedPackageName,
} from "./PackageSelection";
import { Reveal } from "./Reveal";
import "./packages.css";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/packages",
  title: "Brand Campaign Packages & Pricing | Live En Synergy",
  description:
    "Explore Live En Synergy brand campaign packages. Choose a campaign designed to build awareness, engage audiences and generate useful research insights.",
});

/**
 * Packages (the Figma "Packages Page" Make file, #82). Prices and participant
 * numbers come from campaign_packages, so this page can't disagree with what
 * a brand is invoiced. "+ VAT" matches INVOICE.vatMode = "on_top_of_package"
 * (src/lib/constants.ts). The per-package details the table doesn't hold
 * (copy, question counts, events) are PACKAGE_DETAILS below, taken from the
 * client's design — a tier an admin adds later still renders, from its own
 * row, with "—" where there's no detail.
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

type Tone = "lime" | "coral" | "teal";

const PACKAGE_DETAILS: Record<
  string,
  { tone: Tone; label?: string; description: string; pre: number; post: number | null; multiEvent: boolean }
> = {
  starter: {
    tone: "lime",
    description:
      "An accessible starting point for brands looking to connect with live-event audiences and gather valuable consumer feedback.",
    pre: 16,
    post: null,
    multiEvent: false,
  },
  growth: {
    tone: "coral",
    label: "Most popular",
    description:
      "Take your audience engagement further with pre-event and post-event research, giving your brand more opportunities to understand consumer perceptions and feedback.",
    pre: 18,
    post: 10,
    multiEvent: false,
  },
  premium: {
    tone: "teal",
    description:
      "Designed for brands seeking broader event opportunities, greater research capacity and a more comprehensive understanding of their audiences.",
    pre: 20,
    post: 12,
    multiEvent: true,
  },
};

const TONE: Record<Tone, string> = {
  lime: "var(--color-les-lime)",
  coral: "var(--color-les-coral)",
  teal: "var(--color-les-teal)",
};
const TONE_ORDER: Tone[] = ["lime", "coral", "teal"];

const CAMPAIGN_ELEMENTS = [
  {
    number: "01",
    title: "Branded Research Surveys",
    text: "Custom-designed surveys incorporating your brand identity, messaging and campaign content to create a research experience aligned with your objectives.",
  },
  {
    number: "02",
    title: "Audience Engagement",
    text: "Connect with live-event audiences through participating artists and event organisers, creating opportunities for meaningful brand interaction.",
  },
  {
    number: "03",
    title: "Participant Benefits",
    text: "Encourage participation by offering audiences brand-funded event ticket discounts or other approved benefits.",
  },
  {
    number: "04",
    title: "Campaign Management",
    text: "We coordinate the campaign process, from research design and survey configuration to event liaison and campaign delivery.",
  },
  {
    number: "05",
    title: "Data and Insights",
    text: "Understand audience opinions, preferences and feedback through anonymised survey responses and research analysis.",
  },
  {
    number: "06",
    title: "Campaign Reporting",
    text: "Access downloadable anonymised response data, visual dashboards, charts and AI-generated summaries, insights and recommendations.",
  },
];

const JOURNEY = [
  {
    title: "Build Your Campaign",
    text: "Tell us about your brand, campaign objectives and research requirements through our campaign-building process.",
  },
  {
    title: "Design and Prepare",
    text: "We develop your branded research survey and coordinate the campaign arrangements with the selected event or organiser.",
  },
  {
    title: "Connect with Audiences",
    text: "Your campaign is promoted to the event's audience, encouraging participation through the applicable participant benefit.",
  },
  {
    title: "Discover Your Insights",
    text: "Receive your campaign results, audience feedback and research insights to help inform your future decisions.",
  },
];

const FAQS: [string, string][] = [
  [
    "Are the participant numbers guaranteed?",
    "No. The participant figures shown are estimated valid participation targets rather than guaranteed response numbers. Actual participation depends on factors including event audience engagement, campaign eligibility and participation conditions.",
  ],
  [
    "Can I customise my survey?",
    "Yes. Your survey is designed around your campaign objectives and research requirements, within the question limits of your selected package.",
  ],
  [
    "What's the difference between pre-event and post-event surveys?",
    "Pre-event surveys gather audience opinions, preferences and feedback ahead of an event. Post-event surveys provide an opportunity to understand audience experiences and gather additional feedback after the event.",
  ],
  [
    "Can I use more than one event?",
    "The Starter and Growth packages cover one live event. Premium supports multiple live events, subject to campaign planning and agreement.",
  ],
  [
    "What will I receive after my campaign?",
    "You'll receive anonymised survey response data, campaign dashboards, visual charts and an AI-generated report containing summaries, insights and recommendations.",
  ],
  [
    "Can I discuss my campaign before choosing a package?",
    "Absolutely. If you're unsure which package is right for your objectives, get in touch and we'll help you explore the possibilities.",
  ],
];

const SIGN_UP = "/auth/sign-up?role=brand";

const gbp = (n: number) => `£${Number(n).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

function PkButton({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: "primary" | "secondary" | "dark";
  children: ReactNode;
}) {
  const className = `pk-btn pk-btn-${variant}`;
  const inner = (
    <>
      {children}
      <span aria-hidden="true">→</span>
    </>
  );
  return href.startsWith("#") ? (
    <a href={href} className={className}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

function SectionIntro({ eyebrow, title, copy, dark = false }: { eyebrow: string; title: string; copy?: string; dark?: boolean }) {
  return (
    <div className="max-w-4xl lg:max-w-none" data-pk-reveal>
      <p className={`pk-eyebrow ${dark ? "text-[var(--color-les-ink)]" : "text-[var(--color-les-lime)]"}`}>
        <span aria-hidden="true" className={dark ? "bg-[var(--color-les-ink)]" : "bg-[var(--color-les-lime)]"} />
        {eyebrow}
      </p>
      <h2 className={`pk-heading pk-h2 mt-5 lg:mt-3 lg:max-w-4xl ${dark ? "text-[var(--color-les-ink)]" : "text-[var(--color-les-cream)]"}`}>{title}</h2>
      {copy && (
        <p className={`mt-6 max-w-3xl text-lg leading-7 lg:mt-3 lg:max-w-none ${dark ? "text-[#172018]" : "text-[var(--color-les-muted)]"}`}>{copy}</p>
      )}
    </div>
  );
}

const range = (values: number[]) => {
  if (values.length === 0) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return lo === hi ? `${lo}` : `${lo}—${hi}`;
};

export default async function PackagesPage() {
  const supabase = await createClient();
  // Active packages are publicly readable; never select the margin (0084).
  const { data } = await supabase
    .from("campaign_packages")
    .select("slug, name, description, participant_count, price_gbp, is_custom_price, min_price_gbp")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  const packages = (data ?? []) as Pkg[];
  const fixed = packages.filter((p) => !p.is_custom_price && p.price_gbp != null);
  const custom = packages.find((p) => p.is_custom_price);

  const tiers = fixed.map((p, i) => {
    const d = PACKAGE_DETAILS[p.slug];
    const tone = d?.tone ?? TONE_ORDER[i % 3];
    const features = [
      p.participant_count ? `${p.participant_count} estimated participants` : null,
      d ? `Up to ${d.pre} pre-event survey questions` : null,
      d?.post ? `Up to ${d.post} post-event survey questions` : null,
      "Survey hosting and campaign management",
      d ? (d.multiEvent ? "Multiple live events" : "One live event") : null,
      "Audience insights and analysis",
      "Campaign report",
    ].filter((f): f is string => !!f);
    return { ...p, details: d, tone, accent: TONE[tone], features, description: d?.description ?? p.description ?? "" };
  });

  const initial = tiers.find((t) => t.details?.label)?.name ?? tiers[0]?.name ?? null;

  // Hero panel summary, derived from the same rows.
  const participantsRange = range(tiers.flatMap((t) => (t.participant_count ? [t.participant_count] : [])));
  const questionsRange = range(tiers.flatMap((t) => (t.details ? [t.details.pre + (t.details.post ?? 0)] : [])));
  const eventsRange = tiers.some((t) => t.details?.multiEvent) ? "1—∞" : tiers.length ? "1" : null;

  const comparison: { label: string; cells: string[]; included?: boolean }[] = [
    { label: "Package price", cells: tiers.map((t) => gbp(t.price_gbp!)) },
    { label: "Estimated participants", cells: tiers.map((t) => (t.participant_count ? `${t.participant_count}` : "—")) },
    { label: "Pre-event questions", cells: tiers.map((t) => (t.details ? `${t.details.pre}` : "—")) },
    { label: "Post-event questions", cells: tiers.map((t) => (t.details?.post ? `${t.details.post}` : "—")) },
    { label: "Live events", cells: tiers.map((t) => (t.details ? (t.details.multiEvent ? "Multiple" : "1") : "—")) },
    ...["Survey hosting", "Campaign management", "Audience insights", "Campaign report"].map((label) => ({
      label,
      cells: tiers.map(() => "Included"),
      included: true,
    })),
  ];

  return (
    <div className="les-design pk-page overflow-x-hidden bg-[var(--color-les-ink)] text-[var(--color-les-cream)]">
      <Reveal />
      <noscript>
        <style>{"[data-pk-reveal],.pk-journey-card{opacity:1!important;transform:none!important}.pk-metric-bar{width:var(--pk-bar-width)!important}"}</style>
      </noscript>

      <PackageSelectionProvider initial={initial}>
        {/* Hero */}
        <section className="relative py-20 lg:py-28">
          <div className="pk-hero-grid" aria-hidden="true" />
          <div className="relative pk-wrap grid items-center gap-16 lg:grid-cols-[1.05fr_.95fr]">
            <div data-pk-reveal>
              <p className="pk-kicker text-[var(--color-les-lime)]">CAMPAIGN PACKAGES</p>
              <h1 className="pk-h1 mt-7 max-w-3xl text-[var(--color-les-cream)]">
                Find the Right Package
                <br />
                for Your <span className="text-[var(--color-les-lime)]">Brand.</span>
              </h1>
              <p className="mt-8 max-w-2xl text-xl leading-8 text-[var(--color-les-muted)]">
                Whether you&apos;re looking to introduce your brand to live event audiences, gather consumer feedback or
                build deeper audience connections, our campaign packages give you the tools to make it happen.
              </p>
              <p className="mt-5 max-w-2xl text-base leading-7 text-[#7a8c7a]">
                Choose a package that aligns with your objectives, and let&apos;s build a campaign around your brand.
              </p>
              <div className="mt-9 flex flex-wrap gap-4">
                <PkButton href={SIGN_UP}>BUILD A CAMPAIGN</PkButton>
                {tiers.length > 0 && (
                  <PkButton href="#compare" variant="secondary">
                    COMPARE PACKAGES
                  </PkButton>
                )}
              </div>
            </div>

            {tiers.length > 0 && (
              <div className="relative" data-pk-reveal>
                <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-[var(--color-les-lime)]/5 blur-3xl" />
                <div className="relative rounded-2xl border bg-[var(--color-les-panel)] p-5 sm:p-8">
                  <div className="flex items-end justify-between border-b pb-6">
                    <div>
                      <p className="pk-kicker text-[var(--color-les-teal)]">CHOOSE YOUR SCALE</p>
                      <p className="pk-display mt-3 text-4xl">A PACKAGE FOR EVERY AMBITION.</p>
                    </div>
                  </div>
                  <div className="mt-8 space-y-5">
                    {tiers.map((t, index) => (
                      <div key={t.slug}>
                        <div className="mb-2 flex items-end justify-between gap-4">
                          <span className="pk-kicker">
                            {String(index + 1).padStart(2, "0")} / {t.name}
                          </span>
                          <span className="pk-display text-2xl">{gbp(t.price_gbp!)}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#213121]" aria-hidden="true">
                          <div
                            className="pk-metric-bar h-full rounded-full"
                            style={
                              {
                                background: t.accent,
                                "--pk-bar-width": `${Math.min(100, 56 + index * 22)}%`,
                              } as CSSProperties
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 grid grid-cols-3 border-t pt-6 text-center">
                    <div>
                      <strong className="pk-display block text-3xl text-[var(--color-les-lime)]">{participantsRange ?? "—"}</strong>
                      <span className="text-xs text-[#7a8c7a]">participants</span>
                    </div>
                    <div className="border-x">
                      <strong className="pk-display block text-3xl text-[var(--color-les-teal)]">{questionsRange ?? "—"}</strong>
                      <span className="text-xs text-[#7a8c7a]">questions</span>
                    </div>
                    <div>
                      <strong className="pk-display block text-3xl text-[var(--color-les-coral)]">{eventsRange ?? "—"}</strong>
                      <span className="text-xs text-[#7a8c7a]">events</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Packages */}
        {tiers.length > 0 && (
          <section id="packages" className="scroll-mt-20 bg-[#0f1a10] py-20 lg:py-11">
            <div className="pk-wrap">
              <SectionIntro
                eyebrow="EXPLORE YOUR OPTIONS"
                title="Three Packages. One Powerful Opportunity."
                copy="Explore our campaign packages, each designed to connect your brand with live-event audiences through meaningful participation, tailored research and valuable insights."
              />
              <div className="mt-10 grid gap-6 lg:mt-7 lg:grid-cols-3">
                {tiers.map((t, index) => (
                  <SelectablePackageCard key={t.slug} name={t.name} delay={index * 90}>
                    {t.details?.label && (
                      <span className="absolute right-5 top-0 -translate-y-1/2 rounded-full bg-[var(--color-les-lime)] px-4 py-2 text-[length:calc((min(10px,var(--les-knee,9999px))_+_max(10px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold tracking-[.16em] text-[var(--color-les-ink)]">
                        {t.details.label.toUpperCase()}
                      </span>
                    )}
                    <h3 className="pk-kicker" style={{ color: t.accent }}>
                      {t.name}
                    </h3>
                    <div className="mt-5 flex items-end gap-2 lg:mt-2">
                      <p className="pk-display text-6xl">{gbp(t.price_gbp!)}</p>
                      <span className="pb-2 text-sm text-[#7a8c7a]">+ VAT</span>
                    </div>
                    <p className="mt-6 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-6 text-[var(--color-les-muted)] min-h-24 lg:mt-3">{t.description}</p>
                    <div aria-hidden="true" className="my-6 h-px bg-[var(--color-les-line)] lg:hidden" />
                    <p className="pk-kicker flex items-center gap-4 lg:mt-4">
                      WHAT&apos;S INCLUDED
                      <span aria-hidden="true" className="hidden h-px flex-1 bg-[var(--color-les-line)] lg:block" />
                    </p>
                    <ul className="mt-5 flex-1 space-y-3 lg:mt-4 lg:space-y-1">
                      {t.features.map((feature) => (
                        <li key={feature} className="flex gap-3 text-sm leading-5 text-[var(--color-les-muted)] lg:leading-[18px]">
                          <span className="text-[var(--color-les-lime)]" aria-hidden="true">
                            +
                          </span>
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-8 lg:mt-4">
                      <ChoosePackageButton name={t.name} />
                    </div>
                  </SelectablePackageCard>
                ))}
              </div>

              {custom && (
                <div
                  data-pk-reveal
                  className="relative mt-6 overflow-hidden rounded-xl border bg-[var(--color-les-panel)] lg:mt-4"
                >
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[var(--color-les-lime)]" />
                  <div className="flex flex-wrap items-center justify-between gap-6 px-7 py-7 md:px-8 lg:py-3">
                    <div>
                      <h3 className="pk-kicker uppercase text-[var(--color-les-lime)]">{custom.name}</h3>
                      <p className="pk-display mt-3 text-4xl lg:mt-1">
                        {custom.min_price_gbp ? `From ${gbp(custom.min_price_gbp)}` : "Bespoke"}
                        {custom.min_price_gbp ? <span className="ml-2 font-display text-sm font-normal text-[#7a8c7a]">+ VAT</span> : null}
                      </p>
                    </div>
                    <p className="max-w-[420px] basis-full md:flex-1 lg:max-w-[560px] text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-6 text-[var(--color-les-muted)]">
                      A custom campaign or a bespoke brief tailored to your research needs. Talk to us about scope.
                    </p>
                    <PkButton href="/contact?subject=Enterprise%20campaign" variant="secondary">
                      DISCUSS A CAMPAIGN
                    </PkButton>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* More than just a survey */}
        <section className="py-20 lg:py-12">
          <div className="pk-wrap">
            <SectionIntro
              eyebrow="MORE THAN JUST A SURVEY"
              title="Everything You Need to Turn Participation into Insight."
              copy="Every Live En Synergy campaign brings together the essential elements of audience engagement and consumer research."
            />
            <CampaignElements items={CAMPAIGN_ELEMENTS} />
          </div>
        </section>

        {/* Journey */}
        <section id="journey" className="scroll-mt-20 bg-[var(--color-les-lime)] py-20 text-[var(--color-les-ink)] lg:py-24">
          <div className="pk-wrap">
            <SectionIntro eyebrow="YOUR CAMPAIGN JOURNEY" title="From Campaign Idea to Valuable Insight." dark />
            <ol className="pk-journey relative mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4" data-pk-reveal>
              {JOURNEY.map((item, index) => (
                <li
                  key={item.title}
                  className="pk-journey-card relative rounded-xl bg-[var(--color-les-ink)] p-7 text-[var(--color-les-cream)]"
                  style={{ "--pk-reveal-delay": `${index * 120}ms` } as CSSProperties}
                >
                  <p className="pk-display text-5xl text-[var(--color-les-lime)]">{String(index + 1).padStart(2, "0")}</p>
                  <h3 className="pk-heading mt-10 text-[length:calc((min(27px,var(--les-knee,9999px))_+_max(27px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-[1.05]">{item.title}</h3>
                  <p className="mt-4 text-sm leading-6 text-[var(--color-les-muted)]">{item.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Compare */}
        {tiers.length > 0 && (
          <section id="compare" className="scroll-mt-20 bg-[#0f1a10] py-20 lg:py-12">
            <div className="pk-wrap">
              <SectionIntro
                eyebrow="FIND YOUR FIT"
                title="Compare Campaign Packages."
                copy="Choose the package that best aligns with your research objectives and event requirements."
              />
              <div className="mt-12 overflow-x-auto rounded-xl border lg:mt-8" data-pk-reveal>
                <table className="pk-table w-full min-w-[540px] md:min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[var(--color-les-ink)]">
                      <th scope="col" className="text-[var(--color-les-cream)]">
                        WHAT&apos;S INCLUDED
                      </th>
                      {tiers.map((t) => (
                        <th
                          key={t.slug}
                          scope="col"
                          className={t.details?.label ? "text-[var(--color-les-lime)]" : "text-[var(--color-les-cream)]"}
                        >
                          {t.name.toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparison.map((row) => (
                      <tr key={row.label}>
                        <th scope="row" className="text-sm font-normal tracking-normal text-[var(--color-les-cream)]">
                          {row.label}
                        </th>
                        {row.cells.map((cell, index) => (
                          <td key={tiers[index].slug} className="text-[var(--color-les-muted)]">
                            {row.included && (
                              <span className="mr-2 text-[var(--color-les-lime)]" aria-hidden="true">
                                ✓
                              </span>
                            )}
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-6 max-w-5xl text-xs italic lg:mt-4 leading-5 text-[#7a8c7a]">
                All prices are exclusive of VAT. Participant figures are estimates of valid participation, not guaranteed
                response volumes. Campaigns are subject to applicable eligibility, quality-control and campaign conditions.
              </p>
            </div>
          </section>
        )}

        {/* Build */}
        <section id="build" className="relative scroll-mt-20 overflow-hidden bg-[var(--color-les-lime)] py-20 text-[var(--color-les-ink)] lg:py-24">
          {/* Border colour inline: .les-site * (unlayered) would beat a utility. */}
          <div className="pk-cta-ring border" style={{ borderColor: "rgb(8 14 9 / 22%)" }} aria-hidden="true" />
          <div className="relative pk-wrap grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="pk-kicker">LET&apos;S GET STARTED</p>
              <h2 className="pk-heading pk-h2 mt-5 text-[var(--color-les-ink)]">
                Ready to Build Your <SelectedPackageName /> Campaign?
              </h2>
              <p className="mt-6 max-w-3xl text-lg leading-7">
                Whether you already have a clear campaign idea or are still exploring the possibilities, we&apos;re ready to
                help you bring it to life.
              </p>
              <p className="mt-4 max-w-3xl text-base leading-7">
                Choose your preferred package and tell us a little about your brand and objectives. We&apos;ll take it from
                there.
              </p>
            </div>
            <div>
              <PkButton href={SIGN_UP} variant="dark">
                BUILD A <SelectedPackageName upper /> CAMPAIGN
              </PkButton>
              <IfPackageSelected>
                <p className="mt-4 max-w-xs text-sm leading-6">
                  Your selected package:{" "}
                  <strong>
                    <SelectedPackageName />
                  </strong>
                  . Let&apos;s explore what&apos;s possible.
                </p>
              </IfPackageSelected>
            </div>
          </div>
        </section>
      </PackageSelectionProvider>

      {/* FAQs */}
      <section id="faq" className="scroll-mt-20 py-20 lg:py-24">
        <div className="pk-wrap grid gap-12 lg:grid-cols-[.75fr_1.25fr]">
          <div>
            <p className="pk-kicker text-[var(--color-les-lime)]">FREQUENTLY ASKED QUESTIONS</p>
            <h2 className="pk-heading pk-h2 mt-5 text-[var(--color-les-cream)]">The Details, Made Clear.</h2>
            <p className="mt-6 max-w-md text-base leading-7 text-[var(--color-les-muted)]">
              Everything you need to know before choosing your campaign package.
            </p>
            <div className="mt-8">
              <PkButton href={SIGN_UP}>BUILD A CAMPAIGN</PkButton>
            </div>
          </div>
          <div className="divide-y border-y">
            {FAQS.map(([question, answer]) => (
              <details key={question} className="pk-faq">
                <summary>
                  <span>{question}</span>
                  <span className="pk-faq-icon" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
