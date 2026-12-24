import Link from "next/link";
import { Marquee } from "@/components/site/Marquee";
import { FinalCta } from "@/components/site/FinalCta";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/about",
  title: "About Live En Synergy | Connecting Brands & Live Events",
  description:
    "Discover Live En Synergy, a platform bringing brands, artists, event organisers and audiences together through research, engagement and live experiences.",
});

/**
 * About, from the client's Figma Make file "Update About Page" (24 Dec 2026).
 * Copy is the client's, verbatim. Text sizes here are plain px, taken from that
 * design, so they don't go through the public site's 80% text scale.
 */
const STORY = [
  "Live En Synergy was founded on the belief that the relationship between brands and live entertainment could evolve.",
  "Brands are looking for meaningful ways to connect with people. Artists and event organisers are continually creating experiences that bring audiences together. And audiences have perspectives, preferences and opinions that deserve to be heard.",
  "We saw an opportunity to connect these worlds through something more collaborative.",
  "By bringing brand research and live-event participation together, we set out to create a platform where partnerships go beyond visibility and become opportunities for engagement, understanding and shared value.",
  "That idea became Live En Synergy - Live Enhanced by Synergy.",
];

const PURPOSE = [
  {
    color: "var(--color-les-teal)",
    title: "Brands gain insight",
    body: "Connect with live-event audiences, explore perceptions and preferences, and gain valuable research insights to help inform brand decisions.",
  },
  {
    color: "var(--color-les-lime)",
    title: "Audiences gain value",
    body: "Share opinions, express preferences and contribute to brand research while enjoying opportunities to receive participation benefits.",
  },
  {
    color: "var(--color-les-coral)",
    title: "Artists & Events gain support",
    body: "Create additional opportunities to engage audiences, strengthen event relationships and participate in brand-supported partnerships.",
  },
];

export default function AboutPage() {
  return (
    <div className="overflow-x-hidden">
      <section className="les-wedge-down relative overflow-hidden bg-[var(--color-les-lime)] px-5 pb-36 pt-20 md:px-10">
        <p
          aria-hidden
          className="les-poster pointer-events-none absolute right-[-2%] top-[10%] select-none whitespace-nowrap text-[var(--color-les-ink)]/[0.07]"
          style={{ fontSize: "calc((min(clamp(120px, 22vw, 320px),var(--les-knee,9999px)) + max(clamp(120px, 22vw, 320px) - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))" }}
        >
          STORY
        </p>
        <div className="relative z-10 mx-auto max-w-[1200px]">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-[2px] w-8 bg-[var(--color-les-ink)]" />
            <p className="text-[12px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]">Our story</p>
          </div>
          <h1 className="les-poster text-[length:clamp(34px,5.6vw,64px)] text-[var(--color-les-ink)]">
            Creating more value
            <br />
            around live
            <br />
            experiences.
          </h1>
          <div className="mt-10 max-w-[680px] space-y-5 text-[16px] leading-relaxed text-[var(--color-les-ink)]">
            {STORY.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </section>

      <Marquee words={["Brands", "Artists", "Audiences"]} className="flex h-[60px] items-center" />

      <section className="px-5 py-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-16 lg:grid-cols-2">
          <div>
            <p className="les-eyebrow mb-8 text-[12px]! text-[var(--color-les-coral)]">Our bigger purpose</p>
            <h2 className="les-poster text-[length:clamp(32px,3.1vw,35px)] text-[var(--color-les-cream)]">
              More engagement.
              <br />
              More experiences.
              <br />
              More live events.
            </h2>
            <p className="mt-8 max-w-[460px] text-[15px] leading-relaxed text-[var(--color-les-muted)]">
              Our goal is to create more reasons for people to discover, engage with and attend live events. We bring
              together brand research, audience participation and ticket incentives to create value around the
              experiences people care about.
            </p>
          </div>
          <div className="flex flex-col justify-center gap-6">
            {PURPOSE.map((p) => (
              <div key={p.title} className="border-l-2 pl-6 transition-all hover:pl-8" style={{ borderColor: p.color }}>
                <h3 className="les-poster mb-2 text-[length:calc((min(26px,var(--les-knee,9999px))_+_max(26px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]" style={{ color: p.color }}>
                  {p.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-[var(--color-les-muted)]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="les-wedge-up bg-[var(--color-les-panel)] px-5 py-28 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <p className="les-eyebrow mb-6 text-[12px]!">Our philosophy</p>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
            <h2 className="les-poster text-[length:clamp(32px,3.1vw,35px)] text-[var(--color-les-cream)]">
              Making Every Connection <span className="text-[var(--color-les-lime)]">Count.</span>
            </h2>
            <div className="space-y-5 text-[15px] leading-relaxed text-[var(--color-les-muted)]">
              <p>
                Our ambition is to build a connected ecosystem across brands and live entertainment, creating more
                opportunities for collaboration, audience understanding and shared value.
              </p>
              <p>
                We want to help shape a future where brands connect more meaningfully, artists and event organisers
                discover new opportunities, and audiences become an active part of the experience.
              </p>
              <p className="border-l-2 border-[var(--color-les-lime)]! pl-5 font-bold text-[var(--color-les-cream)]">
                Because when three sides come together with a shared purpose, something greater can emerge.
              </p>
            </div>
          </div>
          <p className="mt-10 text-[14px] text-[var(--color-les-muted)]">
            Want to know more?{" "}
            <Link href="/contact" className="text-[var(--color-les-lime)] underline">
              Get in touch
            </Link>{" "}
            or read the{" "}
            <Link href="/how-it-works#faqs" className="text-[var(--color-les-lime)] underline">
              FAQs
            </Link>
            .
          </p>
        </div>
      </section>

      <FinalCta />
    </div>
  );
}
