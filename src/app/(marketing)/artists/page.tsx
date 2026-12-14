import Link from "next/link";
import { Marquee } from "@/components/site/Marquee";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteFaqList } from "@/components/site/SiteFaqList";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/artists",
  title: "Artist & Event Organiser Partnerships | Live En Synergy",
  description:
    "Partner with Live En Synergy to bring brand-funded audience engagement campaigns and event incentives to your live events and audiences.",
});

/**
 * "For artists & organisers" (Figma "Artist & Organisers" page, Nov 2026).
 * Static copy; the partner CTAs go to artist sign-up (organisers sign up as
 * `artist` since the 3 Aug merge). Public artist profiles stay at /artists/[id].
 */

const SIGN_UP = "/auth/sign-up?role=artist";

const HERO_STATS = [
  { stat: "Engage", label: "Give your community more ways to get involved" },
  { stat: "Encourage", label: "Introduce brand-funded campaigns that reward your audience" },
  { stat: "Connect", label: "Build deeper connections with your audience" },
];

const BENEFITS = [
  { title: "Engage your community", body: "Give your followers another way to participate in activity connected to your event and share their opinions.", accent: "var(--color-les-teal)" },
  { title: "Offer a tangible benefit", body: "Give your audience access to incentives or ticket discounts through brand-funded campaigns. We cover the costs of ticket incentives!", accent: "var(--color-les-lime)" },
  { title: "Supporting tickets", body: "A ticket incentive can give interested audience members an additional reason to book and attend your event.", accent: "var(--color-les-teal)" },
  { title: "Be part of a managed campaign", body: "Live En Synergy handles survey design, the research experience and brand reporting, with your role and promotional commitments agreed before launch.", accent: "var(--color-les-lime)" },
  { title: "Create value around your event", body: "Bring together audience engagement and ticket incentives through an agreed campaign, offering more value to your audiences.", accent: "var(--color-les-teal)" },
];

const STEPS = [
  { title: "Tell us about your event", body: "Create your artist or organiser profile and tell us about your event and audience." },
  { title: "Get matched and agree a suitable campaign", body: "Live En Synergy identifies research campaigns that could be relevant to your audience." },
  { title: "Arrange the incentive", body: "We work with you to set up incentives or ticket discount codes for the participating event." },
  { title: "Share with your audience", body: "Post the campaign through your social channels and event communities." },
  { title: "Audiences take part, tickets move", body: "Audiences and eligible fans earn incentives or ticket discounts, giving them more reasons to attend." },
];

const LES_MANAGES = [
  "The brand's campaign brief.",
  "Survey design, hosting and online research experience.",
  "Audience participation and discount-code allocation under the campaign terms.",
  "Campaign insights and reporting to the brand.",
  "Coordination of any agreed check-in or post-event research.",
];

const PARTNER_PROVIDES = [
  "Accurate event information.",
  "The agreed campaign promotion through their available channels.",
  "Coordination with their ticketing provider to configure and accept the discount codes.",
  "Event updates that could affect the campaign or participants.",
  "Any event-day cooperation agreed as part of the campaign.",
];

const TICKET_CONFIRM = [
  "Which event and ticket types qualify.",
  "The discount value and available code allocation.",
  "When codes can be issued and redeemed.",
  "Any ticket availability restrictions.",
  "How the codes will be configured on your partner's ticketing platform.",
];

const THREE_SIDES = [
  { label: "Brands", title: "Brands gain reach and insight.", body: "They connect with relevant audiences through structured research and receive survey responses and campaign reporting.", accent: "var(--color-les-teal)" },
  { label: "Artists", title: "Artists & organisers gain engagement.", body: "They create additional opportunities to connect with their communities through campaigns and ticket incentives.", accent: "var(--color-les-coral)" },
  { label: "Audiences", title: "Audiences gain a voice and a benefit.", body: "They share their opinions and receive ticket discounts for eligible participation.", accent: "var(--color-les-lime)" },
];

const FAQS = [
  { q: "Do I need to find a brand myself?", a: "Not at all! You can simply approach Live En Synergy with details about your event and audience, and we can explore suitable brand opportunities and manage the brand relationship on your behalf. If you already have a potential brand partner in mind, or know a brand that may be interested in supporting your event, we’re equally happy to work with you to coordinate the campaign. All campaigns are subject to suitability and agreement between the relevant parties." },
  { q: "Am I entering a direct partnership agreement with the brand?", a: "No. Under our standard model, your partnership is with Live En Synergy. We manage the campaign and all arrangements with the brand separately, while working directly with you to agree your event’s role and participation. This keeps the process straightforward, with clear arrangements for everyone involved." },
  { q: "Who manages the survey?", a: "Live En Synergy manages and hosts the survey on our platform. We work closely with you to coordinate the campaign details, streamline the process and arrange the necessary event and ticketing details to ensure a smooth experience." },
  { q: "Can we use our existing ticketing platform?", a: "Absolutely! We’re happy to work with your existing ticketing platform. We’ll discuss your current setup with you and make sure it can support the agreed discount-code arrangements before confirming the campaign." },
  { q: "Will my event receive a direct payment?", a: "Every campaign is different, and the financial arrangements will depend on the agreed campaign structure. Where applicable, payments for ticket incentives or other agreed arrangements will be discussed with you in advance, so you know exactly what to expect before confirming your participation." },
  { q: "Are ticket sales or attendance guaranteed?", a: "While our campaigns are designed to encourage audience engagement, create added value and give fans more reasons to attend, we cannot guarantee ticket sales or event attendance. Our aim is to help you build interest in your event and create additional opportunities to connect with your audience." },
];

export default function ArtistsPage() {
  return (
    <div className="overflow-x-hidden">
      {/* Hero — dark stage */}
      <section className="relative overflow-hidden px-5 pt-24 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 55% at 50% 0%, color-mix(in srgb, var(--color-les-lime) 18%, transparent), transparent 70%), radial-gradient(ellipse 40% 40% at 90% 90%, color-mix(in srgb, var(--color-les-teal) 14%, transparent), transparent 70%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.15]"
          style={{ backgroundImage: "radial-gradient(var(--color-les-line) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
        />
        <div className="relative z-10 mx-auto max-w-[1200px] pb-16">
          <div className="mb-8 flex items-center gap-3">
            <span className="h-[2px] w-8 bg-[var(--color-les-lime)]" />
            <p className="les-eyebrow">Artists & organisers</p>
          </div>
          <h1 className="les-poster text-[var(--color-les-cream)]" style={{ fontSize: "clamp(44px, 9vw, 136px)", lineHeight: 0.88 }}>
            Bring more
            <br />
            opportunities
            <br />
            to your <span className="text-[var(--color-les-lime)]">live events.</span>
          </h1>
          <div className="mt-12 grid gap-8 border-t border-[var(--color-les-line)] pt-10 lg:grid-cols-[1fr_1.2fr_auto] lg:items-end">
            <p className="les-poster text-[26px] text-[var(--color-les-cream)]">
              You bring people together.
              <br />
              We help you create more value.
            </p>
            <p className="max-w-[520px] leading-relaxed text-[var(--color-les-muted)]">
              Share brand campaigns with your community, giving your audience the opportunity to earn ticket discounts
              for taking part. More engagement, a stronger connection and more reasons to be part of the live
              experience.
            </p>
            <Link href={SIGN_UP} className="btn btn-primary h-[52px] whitespace-nowrap px-8">
              Become an event partner →
            </Link>
          </div>
        </div>
        <div className="relative z-10 -mx-5 grid bg-[var(--color-les-lime)] md:-mx-10 md:grid-cols-3">
          {HERO_STATS.map((s, i) => (
            <div
              key={s.stat}
              className={`px-6 py-6 md:px-10 ${i < 2 ? "border-b border-[var(--color-les-ink)]/15 md:border-b-0 md:border-r" : ""}`}
            >
              <p className="les-poster text-[32px] leading-none text-[var(--color-les-ink)]">{s.stat}</p>
              <p className="mt-2 text-sm text-[var(--color-les-ink)]/75">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Community */}
      <section className="relative overflow-hidden px-5 py-24 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute -right-4 top-10 select-none text-[var(--color-les-panel)]"
          style={{ fontSize: "clamp(90px, 16vw, 240px)" }}
        >
          COMMUNITY
        </p>
        <div className="relative mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-2">
          <SectionHeading
            eyebrow="Your community. More opportunities."
            intro="From sharing a campaign with your followers to helping fans access incentives or ticket discounts, partnering with Live En Synergy creates another way to connect with your community."
          >
            Give your audience another reason to get <span className="text-[var(--color-les-lime)]">involved.</span>
          </SectionHeading>
          <div className="flex flex-col justify-center gap-6">
            {[
              { accent: "var(--color-les-lime)", text: "We bring together brand research objectives, audience participation and event ticket incentives to create value around live experiences." },
              { accent: "var(--color-les-teal)", text: "You work with Live En Synergy to agree the campaign arrangements for your event. We manage the research and coordinate the campaign with the brand." },
            ].map((c) => (
              <div key={c.text} className="relative bg-[var(--color-les-panel)] p-8">
                {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((pos) => (
                  <span key={pos} aria-hidden className={`absolute h-5 w-5 ${pos}`} style={{ borderColor: c.accent }} />
                ))}
                <p className="text-[17px] leading-relaxed text-[var(--color-les-cream)]">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="les-wedge-up bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading eyebrow="Why partner with Live En Synergy?" eyebrowColor="var(--color-les-coral)">
            Create more opportunities around the{" "}
            <span className="text-[var(--color-les-lime)]">experience you are building.</span>
          </SectionHeading>
          <div className="grid gap-px bg-[var(--color-les-line)] md:grid-cols-6">
            {BENEFITS.map((b, i) => (
              <div
                key={b.title}
                className={`group relative flex flex-col gap-4 overflow-hidden bg-[var(--color-les-ink)] p-8 ${i < 3 ? "md:col-span-2" : "md:col-span-3"}`}
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                  style={{ background: b.accent }}
                />
                <span
                  className="w-fit rounded-full border px-3 py-1 text-[11px] font-bold"
                  style={{ borderColor: b.accent, color: b.accent }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="les-poster text-[28px] text-[var(--color-les-cream)]">{b.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--color-les-muted)]">{b.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Path to partnership */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading eyebrow="How it works">
            Your path to <span className="text-[var(--color-les-lime)]">partnership.</span>
          </SectionHeading>
          <ol className="relative space-y-6 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-px before:bg-[var(--color-les-line)]">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-6">
                <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[var(--color-les-lime)] bg-[var(--color-les-ink)] text-sm font-bold text-[var(--color-les-lime)]">
                  {i + 1}
                </span>
                <div className="les-lift relative flex-1 overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-6 hover:border-[var(--color-les-lime)]">
                  <span
                    aria-hidden
                    className="les-poster pointer-events-none absolute -right-2 -top-4 select-none text-[96px] leading-none text-[var(--color-les-line)]/40"
                  >
                    0{i + 1}
                  </span>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-muted)]">Step 0{i + 1}</p>
                  <h3 className="les-poster mt-2 text-[26px] text-[var(--color-les-cream)]">{s.title}</h3>
                  <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-[var(--color-les-muted)]">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link
            href="/contact?subject=Partnering%20with%20Live%20En%20Synergy"
            className="btn btn-primary mt-10 h-[52px] px-8"
          >
            Discuss your event →
          </Link>
        </div>
      </section>

      {/* Working together */}
      <section className="les-wedge-up bg-[var(--color-les-panel)] px-5 py-32 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading eyebrow="Working together" eyebrowColor="var(--color-les-teal)">
            Working in <span className="text-[var(--color-les-lime)]">synergy.</span>
          </SectionHeading>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              { title: "Live En Synergy manages:", items: LES_MANAGES, accent: "var(--color-les-lime)" },
              { title: "Artists & organisers provide:", items: PARTNER_PROVIDES, accent: "var(--color-les-teal)" },
            ].map((col) => (
              <div key={col.title} className="rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-ink)] p-8">
                <span aria-hidden className="mb-6 block h-1 w-12" style={{ background: col.accent }} />
                <h3 className="les-poster text-[30px]" style={{ color: col.accent }}>
                  {col.title}
                </h3>
                <ul className="mt-6 space-y-4">
                  {col.items.map((item) => (
                    <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-[var(--color-les-muted)]">
                      <span aria-hidden style={{ color: col.accent }}>
                        →
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ticket discounts */}
      <section className="les-wedge-down relative overflow-hidden bg-[var(--color-les-lime)] px-5 pb-36 pt-24 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute bottom-10 left-0 select-none whitespace-nowrap text-[var(--color-les-ink)]/[0.06]"
          style={{ fontSize: "clamp(90px, 16vw, 220px)" }}
        >
          TICKET TICKET TICKET
        </p>
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-2">
          <SectionHeading eyebrow="Ticket discounts, clearly arranged" tone="dark">
            A participant benefit connected to your event.
          </SectionHeading>
          <div className="rounded-2xl bg-[var(--color-les-ink)] p-8">
            <h3 className="les-poster text-[28px] text-[var(--color-les-cream)]">We work with you to confirm:</h3>
            <ol className="mt-6 space-y-4">
              {TICKET_CONFIRM.map((item, i) => (
                <li key={item} className="flex gap-4 border-t border-[var(--color-les-line)] pt-4 text-[15px] text-[var(--color-les-muted)]">
                  <span className="les-poster text-[20px] text-[var(--color-les-lime)]">{String(i + 1).padStart(2, "0")}</span>
                  {item}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Three sides */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading eyebrow="Three sides. One synergy.">
            When brands, artists and audiences benefit, <span className="text-[var(--color-les-lime)]">live events</span>{" "}
            benefit too.
          </SectionHeading>
          <div className="grid gap-6 md:grid-cols-3">
            {THREE_SIDES.map((c) => (
              <div key={c.label} className="border-l-2 bg-[var(--color-les-panel)] p-8" style={{ borderColor: c.accent }}>
                <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: c.accent }}>
                  {c.label}
                </p>
                <h3 className="les-poster mt-3 text-[28px] text-[var(--color-les-cream)]">{c.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--color-les-muted)]">{c.body}</p>
              </div>
            ))}
          </div>
          <p className="les-poster mt-12 text-center text-[clamp(32px,5vw,56px)] text-[var(--color-les-lime)]">That&apos;s the synergy.</p>
        </div>
      </section>

      <Marquee words={["Brands", "Artists", "Audiences", "Live events", "One synergy"]} />

      {/* FAQs */}
      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <SectionHeading eyebrow="Your questions, answered" size="clamp(40px, 5vw, 64px)">
              Before we get <span className="text-[var(--color-les-lime)]">started.</span>
            </SectionHeading>
            <Link href="/how-it-works#faqs" className="btn btn-ghost h-[52px] px-8">
              All partner questions →
            </Link>
          </div>
          <SiteFaqList items={FAQS} />
        </div>
      </section>

      {/* CTA */}
      <section id="partner" className="relative scroll-mt-20 overflow-hidden bg-[var(--color-les-coral)] px-5 py-28 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute bottom-0 right-0 select-none text-[var(--color-les-ink)]/10"
          style={{ fontSize: "clamp(80px, 18vw, 260px)", lineHeight: 0.85 }}
        >
          PARTNER
        </p>
        <div className="relative z-10 mx-auto max-w-[1200px]">
          <p className="mb-8 text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">Become an event partner</p>
          <h2 className="les-poster mb-10 max-w-[900px] text-[var(--color-les-ink)]" style={{ fontSize: "clamp(48px, 8vw, 104px)" }}>
            Tell us what you&apos;re bringing to the stage.
          </h2>
          <p className="mb-10 max-w-[620px] text-lg leading-relaxed text-[var(--color-les-ink)]">
            Set up your artist / event organiser profile. Share your event plans, audience and ticketing details.
            We&apos;ll review whether there is a suitable opportunity and discuss next steps.
          </p>
          <Link href={SIGN_UP} className="btn btn-dark h-[52px] px-8">
            Become an event partner →
          </Link>
        </div>
      </section>
    </div>
  );
}
