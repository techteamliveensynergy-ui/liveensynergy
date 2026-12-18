import Link from "next/link";
import type { ReactNode } from "react";
import { ALL_PARTY_TERMS } from "@/lib/terms";

export const metadata = {
  title: "Policies & Terms",
  description:
    "Live·En·Synergy's terms of service for brands, artists & organisers and audiences, and our privacy, data retention, cookie and third-party policies.",
};

/**
 * Policies & Terms (Dec 2026 site redesign notes): one page, two groups —
 * Terms of Service (general + one per party) and Policies (privacy, data
 * retention, cookies, third parties). /terms, /privacy and /cookies redirect
 * here. The per-party anchors stay `#brand` / `#artist` / `#audience`
 * because sign-up and the fulfilment form already link to `/terms#artist`
 * etc., and a redirect keeps the fragment.
 *
 * The per-party points come from src/lib/terms.ts, the same source as the
 * sign-up checkbox summaries, so they can't drift apart.
 */

type Entry = { id: string; label: string };

const TERMS_INDEX: Entry[] = [
  { id: "terms", label: "General terms" },
  { id: "brand", label: "Brands Terms of Service" },
  { id: "artist", label: "Artists & Organisers Terms of Service" },
  { id: "audience", label: "Audience Terms of Service" },
];

const POLICY_INDEX: Entry[] = [
  { id: "privacy", label: "Privacy Policy" },
  { id: "data-retention", label: "Data Retention" },
  { id: "cookies", label: "Cookies Policy" },
  { id: "third-party", label: "Third Party Policy" },
];

const PARTY_HEADINGS: Record<string, string> = {
  brand: "Brands Terms of Service",
  artist: "Artists & Organisers Terms of Service",
  audience: "Audience Terms of Service",
};

/**
 * Cookie list, written from an audit of what the site actually sets (#47).
 * Everything listed is strictly necessary, so under UK PECR no consent
 * banner is needed. Adding analytics or advertising later (even Vercel
 * Analytics) changes that: it would need a consent banner that blocks it
 * until accepted, and a row here.
 */
const COOKIES: { name: string; provider: string; purpose: string; lasts: string }[] = [
  {
    name: "sb-…-auth-token",
    provider: "Live·En·Synergy (Supabase)",
    purpose: "Keeps you signed in as you move between pages. May be split into numbered parts (…-auth-token.0, .1).",
    lasts: "Until you sign out, or your session expires",
  },
  {
    name: "les-seen",
    provider: "Live·En·Synergy",
    purpose: "Remembers that we've recently noted you as active, so we record it at most every few minutes.",
    lasts: "5 minutes",
  },
  {
    name: "Cloudflare Turnstile",
    provider: "Cloudflare",
    purpose:
      "On survey pages only: checks you're a person, not a bot, so discount codes go to real participants. Cloudflare may set a cookie for this check.",
    lasts: "Set by Cloudflare for the check",
  },
];

const PROVIDERS: { name: string; role: string }[] = [
  { name: "Supabase", role: "Secure database, file storage and sign-in." },
  { name: "Vercel", role: "Hosting the website and platform." },
  { name: "Resend", role: "Sending our emails." },
  { name: "Stripe", role: "Brand invoices and payments." },
  { name: "Cloudflare Turnstile", role: "Protecting surveys from bots." },
  { name: "OpenAI", role: "Helping our team summarise survey results, after identifying details are removed." },
];

function Doc({
  id,
  eyebrow,
  title,
  updated,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-[var(--color-les-line)] pt-10 first:border-t-0 first:pt-0">
      <p className="les-eyebrow">{eyebrow}</p>
      <h2 className="font-poster mt-2 text-[clamp(32px,5vw,48px)] font-black uppercase leading-[0.95] text-[var(--color-les-cream)]">
        {title}
      </h2>
      {updated && <p className="mt-3 text-xs text-[var(--color-les-muted)]/80">Last updated · {updated}</p>}
      <div className="mt-6 space-y-6 rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-6 text-sm leading-relaxed text-[var(--color-les-cream)]/85 md:p-8">
        {children}
      </div>
    </section>
  );
}

function Clause({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-display text-base font-semibold text-[var(--color-les-cream)]">{title}</h3>
      <div className="mt-2 space-y-2">{children}</div>
    </div>
  );
}

const Pending = () => <p className="text-[var(--color-les-muted)]">…full copy to be finalised before launch.</p>;

const inlineLink = "font-semibold text-[var(--color-les-lime)] underline underline-offset-2";

function IndexGroup({ heading, entries }: { heading: string; entries: Entry[] }) {
  return (
    <div>
      <p className="les-eyebrow">{heading}</p>
      <ul className="mt-3 space-y-1.5">
        {entries.map((e) => (
          <li key={e.id}>
            <a
              href={`#${e.id}`}
              className="block rounded-lg px-3 py-1.5 text-sm text-[var(--color-les-muted)] transition-colors hover:bg-[var(--color-les-panel)] hover:text-[var(--color-les-lime)]"
            >
              {e.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PoliciesPage() {
  return (
    <div>
      <section className="border-b border-[var(--color-les-line)] px-5 pb-14 pt-16 md:px-10 md:pt-24">
        <div className="mx-auto max-w-[1200px]">
          <p className="les-eyebrow">Legal</p>
          <h1 className="mt-3 uppercase leading-[0.9] text-[var(--color-les-cream)]" style={{ fontSize: "clamp(56px, 10vw, 112px)" }}>
            Policies <span className="text-[var(--color-les-lime)]">&amp;</span> terms
          </h1>
          <p className="mt-6 max-w-[640px] text-base leading-relaxed text-[var(--color-les-muted)]">
            The terms each party agrees to when they use Live·En·Synergy, and how we look after your data. Questions?{" "}
            <Link href="/contact" className={inlineLink}>
              Contact us
            </Link>
            .
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-14 md:px-10 lg:grid-cols-[260px_1fr] lg:py-20">
        <nav aria-label="Policies and terms" className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <IndexGroup heading="Terms of Service" entries={TERMS_INDEX} />
          <IndexGroup heading="Policies" entries={POLICY_INDEX} />
        </nav>

        <div className="min-w-0 space-y-16">
          {/* ── Terms of Service ─────────────────────────────────────── */}
          <div className="space-y-12">
            <Doc id="terms" eyebrow="Terms of Service" title="General terms" updated="12 July 2026">
              <Clause title="1. Introduction">
                <p>
                  These terms govern your use of the Live·En·Synergy platform as a Brand, Artist, Event Organiser, or
                  Audience Member. By creating an account you agree to these terms, together with the terms for your
                  role below.
                </p>
              </Clause>
              <Clause title="2. Roles & responsibilities">
                <p>
                  Each participant agrees to the responsibilities of their role, including honouring committed
                  sponsorship budgets and reward rules, and providing accurate information for attendance
                  verification.
                </p>
              </Clause>
              <Clause title="3. Platform fees">
                <p>
                  Live·En·Synergy charges a minimum of £315 + VAT or 9% + VAT of the sponsorship budget, whichever is
                  higher. Fees are deducted from the sponsorship budget provided by the brand.
                </p>
              </Clause>
              <Clause title="4. Rewards & verification">
                <p>
                  Rewards are released to audience members subject to the reward rules of each event and successful
                  attendance verification.
                </p>
              </Clause>
              <Pending />
            </Doc>

            {ALL_PARTY_TERMS.map((t) => (
              <Doc key={t.key} id={t.key} eyebrow="Terms of Service" title={PARTY_HEADINGS[t.key]} updated="12 July 2026">
                <p>
                  What you agree to as one of our <strong className="text-[var(--color-les-cream)]">{t.party}</strong>,
                  in addition to the general terms above.
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-[var(--color-les-lime)]">
                  {t.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <Pending />
              </Doc>
            ))}
          </div>

          {/* ── Policies ─────────────────────────────────────────────── */}
          <div className="space-y-12">
            <Doc id="privacy" eyebrow="Policies" title="Privacy Policy" updated="16 October 2026">
              <Clause title="Data we collect">
                <p>
                  We collect the information you provide during sign-up and onboarding (such as your name, contact
                  details and profile information) and data needed to verify event attendance and release rewards.
                </p>
              </Clause>
              <Clause title="How we use it">
                <p>
                  Your data is used to operate the platform — matching sponsors with artists and events, verifying
                  attendance, and processing rewards. Sensitive details are never shared without your consent.
                </p>
              </Clause>
              <Clause title="Surveys and analysis">
                <p>
                  When you answer a sponsored event&apos;s survey, the brand behind it sees totals and charts only —
                  never your name, contact details or your individual answers. To write up the results, our team may
                  use OpenAI&apos;s service to summarise them. Before anything is sent, names, email addresses, phone
                  numbers and other identifying columns are removed; OpenAI receives the worked-out figures and a
                  sample of written answers, and does not use them to train its models.
                </p>
              </Clause>
              <Clause title="Who else handles your data">
                <p>
                  We rely on a small number of providers to run the platform, each handling only what it needs — they
                  are listed in our{" "}
                  <a href="#third-party" className={inlineLink}>
                    Third Party Policy
                  </a>
                  . We don&apos;t sell your data.
                </p>
              </Clause>
              <Clause title="Cookies">
                <p>
                  We only use cookies the platform needs to work — to keep you signed in and to keep surveys free of
                  bots — and no analytics or advertising cookies. Our{" "}
                  <a href="#cookies" className={inlineLink}>
                    Cookies Policy
                  </a>{" "}
                  lists each one.
                </p>
              </Clause>
              <Clause title="Your rights">
                <p>
                  You can access, correct or delete your personal data at any time from your profile, or by{" "}
                  <Link href="/contact" className={inlineLink}>
                    contacting our team
                  </Link>
                  .
                </p>
              </Clause>
              <Pending />
            </Doc>

            {/* No retention schedule has been agreed yet (admin-portal-tracker:
                "Data retention and deletion schedules — to discuss"), so this
                states only what is true today. Don't add periods here until
                the client has confirmed them. */}
            <Doc id="data-retention" eyebrow="Policies" title="Data Retention">
              <Clause title="How long we keep your data">
                <p>
                  We keep your personal data for as long as your account is open and for as long as we need it to run
                  the campaigns, events and payments you have taken part in. Our detailed retention periods are being
                  finalised and will be published here.
                </p>
              </Clause>
              <Clause title="Deleting your data">
                <p>
                  You can ask us to delete your personal data at any time from your profile, or by{" "}
                  <Link href="/contact" className={inlineLink}>
                    contacting our team
                  </Link>
                  .
                </p>
              </Clause>
              <Pending />
            </Doc>

            <Doc id="cookies" eyebrow="Policies" title="Cookies Policy" updated="28 October 2026">
              <Clause title="What cookies are">
                <p>
                  Cookies are small files a website stores in your browser. Some are needed for a site to work at all;
                  others track you for analytics or advertising.
                </p>
              </Clause>
              <Clause title="The short version">
                <p>
                  We only use cookies the platform needs to work — to keep you signed in and to keep surveys free of
                  bots. We don&apos;t use analytics or advertising cookies, and we don&apos;t sell or share what you do
                  here with advertisers. Because every cookie we set is strictly necessary, we don&apos;t ask for
                  consent with a banner.
                </p>
              </Clause>
              <Clause title="Cookies we use">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[32rem] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--color-les-line)] text-[var(--color-les-cream)]">
                        <th className="py-2 pr-3 font-semibold">Cookie</th>
                        <th className="py-2 pr-3 font-semibold">Set by</th>
                        <th className="py-2 pr-3 font-semibold">What it&apos;s for</th>
                        <th className="py-2 font-semibold">How long</th>
                      </tr>
                    </thead>
                    <tbody>
                      {COOKIES.map((c) => (
                        <tr key={c.name} className="border-b border-[var(--color-les-line)] align-top">
                          <td className="py-2 pr-3 font-mono">{c.name}</td>
                          <td className="py-2 pr-3">{c.provider}</td>
                          <td className="py-2 pr-3">{c.purpose}</td>
                          <td className="py-2">{c.lasts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Clause>
              <Clause title="Turning cookies off">
                <p>
                  You can block or delete cookies in your browser&apos;s settings. If you block the sign-in cookie you
                  won&apos;t be able to stay signed in, and if you block Cloudflare&apos;s check on survey pages the
                  survey may not be able to accept your answers.
                </p>
              </Clause>
              <Clause title="Changes">
                <p>
                  If we ever add cookies that aren&apos;t strictly necessary — for example, to measure how the site is
                  used — we&apos;ll update this policy and ask for your consent before setting them.
                </p>
              </Clause>
              <Pending />
            </Doc>

            <Doc id="third-party" eyebrow="Policies" title="Third Party Policy">
              <Clause title="Services we use">
                <p>We rely on a small number of providers to run the platform, each handling only what it needs:</p>
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[var(--color-les-lime)]">
                  {PROVIDERS.map((p) => (
                    <li key={p.name}>
                      <strong className="text-[var(--color-les-cream)]">{p.name}</strong> — {p.role}
                    </li>
                  ))}
                </ul>
                <p>We don&apos;t sell your data, and we don&apos;t share it with advertisers.</p>
              </Clause>
              <Clause title="Videos from other sites">
                <p>
                  Some surveys and profiles include a video from another site. YouTube videos play through
                  YouTube&apos;s privacy-enhanced mode and Vimeo videos with tracking turned off, so they don&apos;t set
                  tracking cookies just because a page loaded. Videos from Instagram, TikTok and Loom only load when
                  you press <strong>Play video</strong>; those sites may then set their own cookies, under their own
                  policies.
                </p>
              </Clause>
              <Clause title="Brands, artists and organisers">
                <p>
                  Brands see survey results only as totals and charts. Audience data is shared with a brand only in
                  aggregate, or where an individual has explicitly consented.
                </p>
              </Clause>
              <Pending />
            </Doc>
          </div>
        </div>
      </div>
    </div>
  );
}
