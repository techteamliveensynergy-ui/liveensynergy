import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PACKAGE_DETAILS, gbp, getSitePackages } from "@/lib/site-packages";
import { PackageCards } from "@/components/site/PackageCards";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteFaqList } from "@/components/site/SiteFaqList";
import { Marquee } from "@/components/site/Marquee";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/packages",
  title: "Brand Campaign Packages & Pricing | Live En Synergy",
  description:
    "Explore Live En Synergy brand campaign packages. Choose a campaign designed to build awareness, engage audiences and generate useful research insights.",
});

/**
 * Campaign packages (Figma "Packages" page, Nov 2026). Prices and participant
 * counts from campaign_packages; question limits and event scope from
 * PACKAGE_DETAILS (src/lib/site-packages.ts). "Continue with …" goes to brand
 * sign-up — the campaign request itself happens in the brand dashboard.
 */

const ELEMENTS = [
  { title: "Branded Research Surveys", body: "Custom-designed surveys incorporating your brand identity, messaging and campaign content to create a research experience aligned with your objectives." },
  { title: "Audience Engagement", body: "Connect with live-event audiences through participating artists and event organisers, creating opportunities for meaningful brand interaction." },
  { title: "Participant Benefits", body: "Encourage participation by offering audiences brand-funded event ticket discounts or other approved benefits." },
  { title: "Campaign Management", body: "We coordinate the campaign process, from research design and survey configuration to event liaison and campaign delivery." },
  { title: "Data and Insights", body: "Understand audience opinions, preferences and feedback through anonymised survey responses and research analysis." },
  { title: "Campaign Reporting", body: "Access downloadable anonymised response data, visual dashboards, charts and AI-generated summaries, insights and recommendations." },
];

const JOURNEY = [
  { title: "Build Your Campaign", body: "Tell us about your brand, campaign objectives and research requirements through our campaign-building process." },
  { title: "Design and Prepare", body: "We develop your branded research survey and coordinate the campaign arrangements with the selected event or organiser." },
  { title: "Connect with Audiences", body: "Your campaign is promoted to the event's audience, encouraging participation through the applicable participant benefit." },
  { title: "Discover Your Insights", body: "Receive your campaign results, audience feedback and research insights to help inform your future decisions." },
];

const FAQS = [
  { q: "Are the participant numbers guaranteed?", a: "No. The participant figures shown are estimated valid participation targets rather than guaranteed response numbers. Actual participation depends on factors including event audience engagement, campaign eligibility and participation conditions." },
  { q: "Can I customise my survey?", a: "Yes. Your survey is designed around your campaign objectives and research requirements, within the question limits of your selected package." },
  { q: "What's the difference between pre-event and post-event surveys?", a: "Pre-event surveys gather audience opinions, preferences and feedback ahead of an event. Post-event surveys provide an opportunity to understand audience experiences and gather additional feedback after the event." },
  { q: "Can I use more than one event?", a: "The Starter and Growth packages cover one live event. Premium supports multiple live events, subject to campaign planning and agreement." },
  { q: "What will I receive after my campaign?", a: "You'll receive anonymised survey response data, campaign dashboards, visual charts and an AI-generated report containing summaries, insights and recommendations." },
  { q: "Can I discuss my campaign before choosing a package?", a: "Absolutely. If you're unsure which package is right for your objectives, get in touch and we'll help you explore the possibilities." },
];

export default async function PackagesPage() {
  const supabase = await createClient();
  const { fixed, custom } = await getSitePackages(supabase);

  // Comparison rows derived from the same data as the cards.
  const counts = fixed.map((p) => p.participant_count ?? 0).filter(Boolean);
  const pre = fixed.map((p) => PACKAGE_DETAILS[p.slug]?.preQuestions ?? 0);
  const totals = fixed.map((p) => (PACKAGE_DETAILS[p.slug]?.preQuestions ?? 0) + (PACKAGE_DETAILS[p.slug]?.postQuestions ?? 0));
  const range = (xs: number[]) => (xs.length ? (Math.min(...xs) === Math.max(...xs) ? `${xs[0]}` : `${Math.min(...xs)}—${Math.max(...xs)}`) : "—");
  const included = "Included";
  const rows: [string, ...string[]][] = [
    ["Package price", ...fixed.map((p) => gbp(p.price_gbp!))],
    ["Estimated participants", ...fixed.map((p) => (p.participant_count ? String(p.participant_count) : "—"))],
    ["Pre-event questions", ...pre.map((n) => (n ? String(n) : "—"))],
    ["Post-event questions", ...fixed.map((p) => (PACKAGE_DETAILS[p.slug]?.postQuestions ? String(PACKAGE_DETAILS[p.slug]!.postQuestions) : "—"))],
    ["Live events", ...fixed.map((p) => (PACKAGE_DETAILS[p.slug]?.events === "Multiple live events" ? "Multiple" : "1"))],
    ["Survey hosting", ...fixed.map(() => included)],
    ["Campaign management", ...fixed.map(() => included)],
    ["Audience insights", ...fixed.map(() => included)],
    ["Campaign report", ...fixed.map(() => included)],
  ];

  return (
    <div className="overflow-x-hidden">
      {/* Hero */}
      <section className="les-wedge-down relative overflow-hidden bg-[var(--color-les-lime)] px-5 pb-40 pt-24 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute right-[-4%] top-[6%] select-none whitespace-nowrap text-[var(--color-les-ink)]/[0.07]"
          style={{ fontSize: "clamp(110px, 20vw, 300px)" }}
        >
          PACKAGES
        </p>
        <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-end gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="mb-6 flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[var(--color-les-ink)]" />
              <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">Campaign packages</p>
            </div>
            <h1 className="les-poster text-[var(--color-les-ink)]" style={{ fontSize: "clamp(48px, 8vw, 112px)" }}>
              Choose your
              <br />
              campaign.
            </h1>
            <p className="mt-8 max-w-[620px] text-lg leading-relaxed text-[var(--color-les-ink)]">
              Whether you&apos;re looking to introduce your brand to live event audiences, gather consumer feedback or
              build deeper audience connections, our campaign packages give you the tools to make it happen.
            </p>
            <p className="mt-4 max-w-[620px] leading-relaxed text-[var(--color-les-ink)]/75">
              Choose a package that aligns with your objectives, and let&apos;s build a campaign around your brand.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="#choose" className="btn btn-dark h-[52px] px-8">
                Build a campaign →
              </Link>
              <Link
                href="#compare"
                className="btn h-[52px] border border-[var(--color-les-ink)] px-8 text-[var(--color-les-ink)] hover:bg-[var(--color-les-ink)]/10"
              >
                Compare packages
              </Link>
            </div>
          </div>
          {/* Scale panel */}
          <div className="rounded-2xl bg-[var(--color-les-ink)] p-8 text-[var(--color-les-cream)]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-lime)]">Choose your scale</p>
            <p className="les-poster mt-2 text-[28px]">A package for every ambition.</p>
            {fixed.length > 0 && (
            <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-[var(--color-les-line)] pt-6">
              {[
                [range(counts), "Participants"],
                [range(totals), "Questions"],
                ["1—∞", "Live events"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="les-poster text-[30px] leading-none text-[var(--color-les-lime)]">{v}</dt>
                  <dd className="mt-2 text-[11px] uppercase tracking-[0.14em] text-[var(--color-les-muted)]">{l}</dd>
                </div>
              ))}
            </dl>
            )}
            <ul className="mt-6 space-y-2 border-t border-[var(--color-les-line)] pt-6">
              {fixed.map((p, i) => (
                <li key={p.slug} className="flex items-center justify-between text-sm">
                  <span className="text-[var(--color-les-muted)]">
                    0{i + 1} / {p.name}
                  </span>
                  <span className="font-bold" style={{ color: PACKAGE_DETAILS[p.slug]?.accent }}>
                    {gbp(p.price_gbp!)}
                    <span className="ml-1 text-[10px] font-normal text-[var(--color-les-muted)]">+ VAT</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* The packages */}
      <section id="choose" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading
            eyebrow="Explore your options"
            intro="Explore our campaign packages, each designed to connect your brand with live-event audiences through meaningful participation, tailored research and valuable insights."
          >
            Three packages.
            <br />
            One powerful opportunity.
          </SectionHeading>
          <PackageCards fixed={fixed} custom={custom} showDescription />
        </div>
      </section>

      <Marquee words={["Research", "Engagement", "Benefits", "Insight"]} />

      {/* Everything you need */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading
            eyebrow="More than just a survey"
            intro="Every Live En Synergy campaign brings together the essential elements of audience engagement and consumer research."
          >
            Everything you need to turn
            <br />
            participation into insight.
          </SectionHeading>
          <div className="grid gap-px bg-[var(--color-les-line)] sm:grid-cols-2 lg:grid-cols-3">
            {ELEMENTS.map((e, i) => (
              <div key={e.title} className="group flex flex-col gap-4 bg-[var(--color-les-ink)] p-8 transition-colors hover:bg-[var(--color-les-panel)]">
                <p className="text-[11px] text-[var(--color-les-muted)] transition-colors group-hover:text-[var(--color-les-lime)]">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="les-poster text-[30px] text-[var(--color-les-cream)]">{e.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--color-les-muted)]">{e.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="les-wedge-up bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading eyebrow="Your campaign journey" eyebrowColor="var(--color-les-coral)">
            From campaign idea
            <br />
            to valuable insight.
          </SectionHeading>
          <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {JOURNEY.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-4 border-t-2 border-[var(--color-les-lime)] pt-6">
                <span className="les-poster text-[48px] leading-none text-[var(--color-les-line)]">0{i + 1}</span>
                <h3 className="les-poster text-[26px] text-[var(--color-les-cream)]">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-[var(--color-les-muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Compare */}
      {fixed.length > 0 && (
        <section id="compare" className="scroll-mt-20 px-5 py-24 md:px-10">
          <div className="mx-auto max-w-[1200px]">
            <SectionHeading
              eyebrow="Find your fit"
              intro="Choose the package that best aligns with your research objectives and event requirements."
            >
              Compare campaign packages.
            </SectionHeading>
            <div className="overflow-x-auto rounded-2xl border border-[var(--color-les-line)]">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[var(--color-les-panel)]">
                    <th scope="col" className="px-5 py-4 text-[11px] font-normal uppercase tracking-[0.16em] text-[var(--color-les-muted)]">
                      What&apos;s included
                    </th>
                    {fixed.map((p) => (
                      <th
                        key={p.slug}
                        scope="col"
                        className="px-5 py-4 text-[11px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: PACKAGE_DETAILS[p.slug]?.accent }}
                      >
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, ...cells]) => (
                    <tr key={label} className="border-t border-[var(--color-les-line)]">
                      <th scope="row" className="px-5 py-4 font-normal text-[var(--color-les-muted)]">
                        {label}
                      </th>
                      {cells.map((c, i) => (
                        <td key={i} className="px-5 py-4 text-[var(--color-les-cream)]">
                          {c === included ? (
                            <span className="text-[var(--color-les-lime)]">
                              ✓ <span className="text-[var(--color-les-cream)]">{c}</span>
                            </span>
                          ) : (
                            c
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-[var(--color-les-muted)]/70">
              All prices are exclusive of VAT. Participant figures are estimates of valid participation, not guaranteed
              response volumes. Campaigns are subject to applicable eligibility, quality-control and campaign conditions.
            </p>
          </div>
        </section>
      )}

      {/* Get started */}
      <section className="les-wedge-down bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] items-end gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="mb-6 text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">Let&apos;s get started</p>
            <h2 className="les-poster text-[var(--color-les-ink)]" style={{ fontSize: "clamp(44px, 7vw, 96px)" }}>
              Ready to build
              <br />
              your campaign?
            </h2>
            <p className="mt-8 max-w-[560px] text-lg leading-relaxed text-[var(--color-les-ink)]">
              Whether you already have a clear campaign idea or are still exploring the possibilities, we&apos;re ready
              to help you bring it to life. Choose your preferred package and tell us a little about your brand and
              objectives. We&apos;ll take it from there.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <Link href="/auth/sign-up?role=brand" className="btn btn-dark h-[52px] px-8">
              Build a campaign →
            </Link>
            <Link
              href="/contact?subject=Choosing%20a%20campaign%20package"
              className="btn h-[52px] border-2 border-[var(--color-les-ink)] px-8 text-[var(--color-les-ink)] hover:bg-[var(--color-les-ink)]/10"
            >
              Talk to us first →
            </Link>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faq" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <SectionHeading eyebrow="Frequently asked questions" size="clamp(40px, 5vw, 64px)" intro="Everything you need to know before choosing your campaign package.">
              The details,
              <br />
              made clear.
            </SectionHeading>
            <Link href="/how-it-works#faqs" className="btn btn-ghost h-[52px] px-8">
              All questions →
            </Link>
          </div>
          <SiteFaqList items={FAQS} />
        </div>
      </section>
    </div>
  );
}
