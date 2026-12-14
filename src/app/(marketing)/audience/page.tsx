import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getPublicLiveEvents } from "@/lib/public-event";
import { LiveEventCards } from "@/components/site/LiveEventCards";
import { Marquee } from "@/components/site/Marquee";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteFaqList } from "@/components/site/SiteFaqList";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/audience",
  title: "Discover Events & Audience Benefits | Live En Synergy",
  description:
    "Discover live event campaigns, take part in interactive surveys and explore opportunities to receive ticket discounts and other event-related benefits.",
});

/**
 * "For audiences" (Figma "Audiences" page, Nov 2026). The mock-up's sample
 * campaign card ("Up to 25% off", "18+ UK") is replaced by real live
 * campaigns from public_live_events() (0095); with none live, the section
 * says so and points at /events. The survey preview is illustrative.
 */

const LOOP = [
  { title: "Participate", body: "Share what you really think" },
  { title: "Benefit", body: "Unlock eligible rewards" },
  { title: "Experience", body: "Make live memories" },
];

const STEPS = [
  { title: "Spot", body: "Find a live campaign that feels relevant to you." },
  { title: "Discover", body: "Read the topic, event, timing and eligibility before you begin." },
  { title: "Participate", body: "Share your genuine views through a short, focused survey." },
  { title: "Receive", body: "If eligible, unlock the benefit tied to the campaign." },
  { title: "Experience", body: "Redeem your reward, show up and make a memory." },
];

const VALUES = [
  { label: "Your voice", title: "Share your opinion.", body: "Help brands understand what matters to you.", accent: "var(--color-les-lime)" },
  { label: "New energy", title: "Discover the unexpected.", body: "Find campaigns connected to new artists & live events.", accent: "var(--color-les-teal)" },
  { label: "Live culture", title: "Support the scene.", body: "Create momentum around the experiences you value.", accent: "var(--color-les-coral)" },
  { label: "More access", title: "Get closer.", body: "Turn a few thoughtful minutes into more reasons to attend.", accent: "var(--color-les-lime)" },
];

const FAQS = [
  { q: "Who can take part?", a: "Every campaign is a little different and may have its own eligibility requirements, which may include age, location or other criteria. Please check the campaign details to see if you're eligible before getting started." },
  { q: "Is it free to take part?", a: "Absolutely! Taking part in Live En Synergy campaigns and sharing your opinions is completely free." },
  { q: "Will every survey receive a benefit?", a: "Many campaigns offer a special benefit, such as a ticket discount. Benefits may be limited and depend on meeting the campaign requirements and successfully completing the survey." },
  { q: "Where do I use my reward or discount code?", a: "You can use your code at checkout on the ticketing website specified in the campaign details. Just follow the instructions provided and remember to check any expiry dates." },
  { q: "Can I take part in more than one campaign?", a: "Absolutely. You can explore and participate in multiple campaigns, provided you meet the eligibility requirements for each one." },
];

export default async function AudiencePage() {
  const supabase = await createClient();
  const live = await getPublicLiveEvents(supabase);

  return (
    <div className="overflow-x-hidden">
      {/* Hero */}
      <section className="relative overflow-hidden px-5 pb-24 pt-20 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 50% 50% at 85% 20%, color-mix(in srgb, var(--color-les-teal) 16%, transparent), transparent 70%), radial-gradient(ellipse 45% 45% at 10% 90%, color-mix(in srgb, var(--color-les-coral) 12%, transparent), transparent 70%)",
          }}
        />
        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="les-eyebrow mb-6">For curious crowds</p>
            <h1 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(48px, 10vw, 140px)", lineHeight: 0.88 }}>
              Discover events.
              <br />
              Take part.
              <br />
              <span className="text-[var(--color-les-lime)]">Enjoy more.</span>
            </h1>
            <p className="mt-8 max-w-[520px] text-lg leading-relaxed text-[var(--color-les-muted)]">
              Take part in short brand research campaigns linked to the live events you love. Tell brands what you really
              think and unlock campaign offers.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="#campaigns" className="btn btn-primary h-[52px] px-8">
                Find a campaign →
              </Link>
              <Link href="#how-it-works" className="btn btn-ghost h-[52px] px-8">
                See how it works ↗
              </Link>
            </div>
          </div>

          {/* Illustrative survey card */}
          <div className="relative" aria-label="Illustrative survey preview" role="img">
            <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rounded-[20px] bg-[var(--color-les-lime)]" />
            <div aria-hidden className="relative flex flex-col gap-5 rounded-[20px] border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-8">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em]">
                <span className="text-[var(--color-les-lime)]">● Live pulse</span>
                <span className="text-[var(--color-les-muted)]">01 / 03</span>
              </div>
              <p className="les-poster text-[32px] text-[var(--color-les-cream)]">What makes a live experience unforgettable?</p>
              {["The atmosphere", "A new discovery", "Sharing it together"].map((a, i) => (
                <p
                  key={a}
                  className={`rounded-lg border px-4 py-3 text-sm ${
                    i === 0
                      ? "border-[var(--color-les-lime)] bg-[var(--color-les-lime)] font-bold text-[var(--color-les-ink)]"
                      : "border-[var(--color-les-line)] text-[var(--color-les-cream)]"
                  }`}
                >
                  {i === 0 ? "●" : "○"}&nbsp;&nbsp;{a}
                </p>
              ))}
              <div className="mt-2 rounded-xl border border-dashed border-[var(--color-les-teal)] p-4">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-les-teal)]">Unlocked</p>
                <p className="les-poster mt-1 text-[22px] text-[var(--color-les-cream)]">
                  A view shared.
                  <br />A benefit unlocked.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The audience loop */}
      <section className="les-wedge-down bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10" aria-label="Audience benefits">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading eyebrow="The audience loop" tone="dark" size="clamp(48px, 8vw, 112px)">
            Your input
            <br />
            goes further.
          </SectionHeading>
          <div className="grid gap-px bg-[var(--color-les-ink)]/20 md:grid-cols-3">
            {LOOP.map((l, i) => (
              <div key={l.title} className="bg-[var(--color-les-lime)] p-8">
                <p className="text-[11px] text-[var(--color-les-ink)]/60">0{i + 1}</p>
                <h3 className="les-poster mt-3 text-[44px] leading-none text-[var(--color-les-ink)]">{l.title}</h3>
                <p className="mt-3 text-[15px] text-[var(--color-les-ink)]/75">{l.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading
            eyebrow="From first survey to next event"
            intro="A simple route from sharing what you think to discovering where live culture could take you next."
          >
            Your voice, <span className="text-[var(--color-les-lime)]">rewarded.</span>
          </SectionHeading>
          <ol className="grid gap-px bg-[var(--color-les-line)] sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="group flex flex-col gap-3 bg-[var(--color-les-ink)] p-6 transition-colors hover:bg-[var(--color-les-panel)]">
                <span className="les-poster text-[44px] leading-none text-[var(--color-les-line)] transition-colors group-hover:text-[var(--color-les-lime)]">
                  0{i + 1}
                </span>
                <h3 className="les-poster text-[28px] text-[var(--color-les-cream)]">{s.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--color-les-muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-[var(--color-les-muted)]">
            You&apos;ll need a free Live En Synergy account to take part — it&apos;s how we send you your code.{" "}
            <Link href="/auth/sign-up?role=audience" className="text-[var(--color-les-lime)] underline">
              Create one
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Values */}
      <section id="value" className="les-wedge-up scroll-mt-20 bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading
            eyebrow="Your participation has value"
            eyebrowColor="var(--color-les-coral)"
            intro="Your views help shape better campaigns and create new connections between audiences, artists and brands."
          >
            A small input.
            <br />
            <span className="text-[var(--color-les-lime)]">A wider signal.</span>
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <div key={v.label} className="les-lift flex flex-col gap-3 rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-ink)] p-7">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em]">
                  <span style={{ color: v.accent }}>{v.label}</span>
                  <span className="text-[var(--color-les-muted)]">0{i + 1}</span>
                </div>
                <h3 className="les-poster text-[28px] text-[var(--color-les-cream)]">{v.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--color-les-muted)]">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live campaigns */}
      <section id="campaigns" className="scroll-mt-20 px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              eyebrow="Open calls / live now"
              intro="Discover live events, explore exciting campaigns and unlock special ticket benefits along the way."
            >
              Find your
              <br />
              next <span className="text-[var(--color-les-lime)]">thing.</span>
            </SectionHeading>
            <Link href="/events" className="btn btn-ghost mb-14 h-[52px] px-8">
              View all campaigns →
            </Link>
          </div>
          {live.length > 0 ? (
            <LiveEventCards events={live.slice(0, 6)} />
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--color-les-line)] p-10 text-center">
              <p className="les-poster text-[28px] text-[var(--color-les-cream)]">No campaigns are open right now.</p>
              <p className="mt-2 text-[var(--color-les-muted)]">New ones open regularly — check the events page or create an account to hear first.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <Link href="/events" className="btn btn-ghost h-[48px] px-6">
                  Browse events →
                </Link>
                <Link href="/auth/sign-up?role=audience" className="btn btn-primary h-[48px] px-6">
                  Create an account →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <Marquee words={["Your voice", "New energy", "Live culture", "More access"]} />

      {/* FAQs */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <SectionHeading eyebrow="Before you take part" size="clamp(48px, 6vw, 80px)">
              Got questions?
            </SectionHeading>
            <Link href="/how-it-works#faqs" className="btn btn-ghost h-[52px] px-8">
              All audience questions →
            </Link>
          </div>
          <SiteFaqList items={FAQS} accent="var(--color-les-teal)" />
        </div>
      </section>

      {/* Closing */}
      <section className="relative overflow-hidden bg-[var(--color-les-lime)] px-5 py-28 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute bottom-0 right-0 select-none text-right text-[var(--color-les-ink)]/[0.06]"
          style={{ fontSize: "clamp(70px, 14vw, 200px)", lineHeight: 0.85 }}
        >
          AUDIENCES
          <br />
          WELCOME
        </p>
        <div className="relative z-10 mx-auto max-w-[1200px]">
          <p className="mb-8 text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">Extra value in your live events journey</p>
          <h2 className="les-poster mb-10 text-[var(--color-les-ink)]" style={{ fontSize: "clamp(56px, 10vw, 128px)" }}>
            Get more
            <br />
            from live.
          </h2>
          <div className="flex flex-wrap gap-4">
            <Link href="/events" className="btn btn-dark h-[52px] px-8">
              Explore campaigns →
            </Link>
            <Link
              href="/auth/sign-up?role=audience"
              className="btn h-[52px] border-2 border-[var(--color-les-ink)] px-8 text-[var(--color-les-ink)] hover:bg-[var(--color-les-ink)]/10"
            >
              Create a free account →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
