import Link from "next/link";
import { AudSurveyCard } from "./AudSurveyCard";
import { AudFaq } from "./AudFaq";
import "./audiences.css";
import { pageMetadata } from "@/lib/seo";

/**
 * Audiences page in the public-site design (Figma "Audiences Page"):
 * hero with a playful survey preview, the audience loop, how taking part
 * works, why it's worth it, a sample live campaign, FAQs and a closing band.
 * Copy is the client's, verbatim. Styling lives in audiences.css (.aud-*).
 */

export const metadata = pageMetadata({
  path: "/audience",
  title: "Discover Events & Audience Benefits | Live En Synergy",
  description:
    "Discover live event campaigns, take part in interactive surveys and explore opportunities to receive ticket discounts and other event-related benefits.",
});

const STEPS = [
  ["Spot", "Find a live campaign that feels relevant to you."],
  ["Discover", "Read the topic, event, timing and eligibility before you begin."],
  ["Participate", "Share your genuine views through a short, focused survey."],
  ["Receive", "If eligible, unlock benefit tied to the campaign."],
  ["Experience", "Redeem your reward, show up and make a memory."],
] as const;

const LOOP = [
  ["Participate", "Share what you really think"],
  ["Benefit", "Unlock eligible rewards"],
  ["Experience", "Make live memories"],
] as const;

const VALUES = [
  ["01", "Your Voice", "Share Your Opinion.", "Help brands understand what matters to\u00a0you."],
  ["02", "New Energy", "Discover The Unexpected.", "Find campaigns connected to new artists & live events."],
  ["03", "Live Culture", "Support The Scene.", "Create momentum around the experiences you value."],
  ["04", "More Access", "Get Closer.", "Turn a few thoughtful minutes into more reasons to attend."],
] as const;

const FAQS = [
  [
    "Who can take part?",
    "Every campaign is a little different and may have its own eligibility requirements, which may include age, location or other criteria. Please check the campaign details to see if you're eligible before getting started.",
  ],
  [
    "Is it free to take part?",
    "Absolutely! Taking part in Live En Synergy campaigns and sharing your opinions is completely free.",
  ],
  [
    "Will every survey receive a benefit?",
    "Many campaigns offer a special benefit, such as a ticket discount. Benefits may be limited and depend on meeting the campaign requirements and successfully completing the survey.",
  ],
  [
    "Where do I use my reward or discount code?",
    "You can use your code at checkout on the ticketing website specified in the campaign details. Just follow the instructions provided and remember to check any expiry dates.",
  ],
  [
    "Can I take part in more than one campaign?",
    "Absolutely. You can explore and participate in multiple campaigns, provided you meet the eligibility requirements for each one.",
  ],
] as const;

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span aria-hidden="true">{diagonal ? "↗" : "→"}</span>;
}

export default function AudiencesPage() {
  return (
    <div className="les-design aud-page">
      {/* Hero */}
      <section className="aud-hero" aria-labelledby="aud-title">
        <div className="aud-hero-copy">
          <p className="aud-eyebrow">For curious crowds</p>
          <h1 id="aud-title">
            Your
            <br />
            Opinion
            <br />
            <span>Matters.</span>
          </h1>
          <span className="aud-hero-ghost" aria-hidden="true">
            AUDIENCES
          </span>
          <div className="aud-hero-intro">
            <p>
              Take part in short brand research campaigns linked to the live events you love. Tell brands what you
              really think and unlock campaign offers
            </p>
            <div className="aud-hero-actions">
              <Link className="aud-btn aud-btn-primary" href="#campaigns">
                Find a campaign <Arrow />
              </Link>
              <Link className="aud-text-link" href="#how-it-works">
                See how it works <Arrow diagonal />
              </Link>
            </div>
          </div>
        </div>

        <div className="aud-playground" role="group" aria-label="Interactive survey preview">
          <div className="aud-orbit aud-orbit-one" aria-hidden="true" />
          <div className="aud-orbit aud-orbit-two" aria-hidden="true" />
          <div className="aud-orbit aud-orbit-three" aria-hidden="true" />
          <AudSurveyCard />
          <div className="aud-ticket">
            <span className="aud-ticket-label">Unlocked</span>
            <strong>
              A View Shared.
              <br />A Benefit Unlocked.
            </strong>
            <span className="aud-ticket-label">LES / AUD / 26</span>
          </div>
        </div>

        <div className="aud-scroll-note" aria-hidden="true">
          <span>SCROLL TO EXPLORE</span>
          <span className="aud-scroll-line" />
        </div>
      </section>

      {/* The audience loop */}
      <section className="aud-benefit-strip" aria-labelledby="aud-loop-title">
        <div className="aud-benefit-strip-heading">
          <p className="aud-eyebrow">The audience loop</p>
          <h2 className="aud-display" id="aud-loop-title">
            Your input
            <br />
            <span>goes further.</span>
          </h2>
        </div>
        <div className="aud-benefit-track">
          {LOOP.map(([title, body], index) => (
            <article className="aud-benefit-item" key={title}>
              <span className="aud-benefit-num" aria-hidden="true">
                0{index + 1}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="aud-section aud-process" id="how-it-works" aria-labelledby="aud-steps-title">
        <div className="aud-heading">
          <p className="aud-eyebrow">From first survey to next event</p>
          <h2 className="aud-display" id="aud-steps-title">
            your voice,
            <br />
            <span>rewarded.</span>
          </h2>
          <p className="aud-section-copy">
            A simple route from sharing what you think to discovering where live culture could take you next.
          </p>
        </div>
        <ol className="aud-steps">
          {STEPS.map(([title, body], index) => (
            <li className="aud-step" key={title}>
              <span className="aud-step-number" aria-hidden="true">
                0{index + 1}
              </span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why participate */}
      <section className="aud-section aud-value" id="value" aria-labelledby="aud-value-title">
        <div className="aud-heading aud-heading-split">
          <div>
            <p className="aud-eyebrow">Your participation has value</p>
            <h2 className="aud-display" id="aud-value-title">
              A small input.
              <br />
              <span>A wider signal.</span>
            </h2>
          </div>
          <p className="aud-section-copy">
            Your views help shape better campaigns and create new connections between audiences, artists and brands.
          </p>
        </div>
        <div className="aud-value-grid">
          {VALUES.map(([number, label, title, body], index) => (
            <article className={`aud-value-card aud-value-card-${index + 1}`} key={number}>
              <div className="aud-value-card-top">
                <span>{number}</span>
                <span>{label}</span>
              </div>
              <div className="aud-value-card-copy">
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
              <span className="aud-value-card-mark" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      {/* Live campaigns */}
      <section className="aud-section aud-campaigns aud-on-lime" id="campaigns" aria-labelledby="aud-campaigns-title">
        <div className="aud-campaign-intro">
          <p className="aud-eyebrow">Open calls / live now</p>
          <h2 className="aud-display" id="aud-campaigns-title">
            Find your
            <br />
            next <span>thing.</span>
          </h2>
          <p>Discover live events, explore exciting campaigns and unlock special ticket benefits along the way.</p>
          <Link className="aud-btn aud-btn-dark" href="/events">
            View all campaigns <Arrow />
          </Link>
        </div>
        <div className="aud-poster-stack" aria-label="Example campaign" role="group">
          <article className="aud-poster aud-poster-main">
            <div className="aud-poster-top">
              <span>Live Research</span>
              <span>4 Min</span>
            </div>
            <p className="aud-poster-kicker">Music / Nightlife / Community</p>
            <h3>
              Tell Us What
              <br />
              Makes Live
              <br />
              <em>Matter.</em>
            </h3>
            <div className="aud-poster-bottom">
              <span>18+ UK Audiences</span>
              <Arrow diagonal />
            </div>
          </article>
          <article className="aud-poster aud-poster-secondary">
            <span className="aud-poster-kicker">Eligible Benefit</span>
            <strong>
              Up To 25% Off
              <br />
              Selected Tickets
            </strong>
            <div className="aud-barcode" aria-hidden="true" />
          </article>
        </div>
      </section>

      {/* FAQs */}
      <section className="aud-section aud-faq" aria-labelledby="aud-faq-title">
        <div className="aud-faq-heading">
          <p className="aud-eyebrow">Before you take part</p>
          <h2 className="aud-display" id="aud-faq-title">
            Got questions.
          </h2>
          <span className="aud-question-mark" aria-hidden="true">
            ?
          </span>
        </div>
        <AudFaq items={FAQS} />
      </section>

      {/* Closing band */}
      <section className="aud-final aud-on-lime" aria-labelledby="aud-final-title">
        <p className="aud-eyebrow">Extra value in your live events journey</p>
        <h2 id="aud-final-title">
          Get more
          <br />
          from <span>live.</span>
        </h2>
        <div className="aud-final-actions">
          <Link className="aud-btn aud-btn-dark" href="/events">
            Explore campaigns <Arrow />
          </Link>
          <Link className="aud-text-link" href="/auth/sign-up?role=audience">
            Join as an audience member <Arrow diagonal />
          </Link>
        </div>
        <div className="aud-stamp" aria-hidden="true">
          AUDIENCES
          <br />
          WELCOME
        </div>
      </section>
    </div>
  );
}
