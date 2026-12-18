import Link from "next/link";
import { LegalTabs } from "@/components/LegalTabs";
import { ALL_PARTY_TERMS, termsVersionLabel, termsHref } from "@/lib/terms";
import { newLegalInForce } from "@/lib/legal-versions";

export const metadata = {
  title: "Terms & Policies",
  description: "Live En Synergy's Terms of Service for brands, artists & event organisers and audiences, and our policies.",
};

/**
 * Terms & Policies hub (Figma "Policies & Terms" notes, Nov 2026): one Terms
 * of Service per party, then the policies. Keeps the #brand / #artist /
 * #audience anchors older links and emails point at. The full documents are
 * /terms/<slug>.
 */

/**
 * Third Party (and Data Retention, hidden for now) are the client's Version 1.1 documents
 * (/data-retention, /third-party), dated 01 January 2027 like the new terms,
 * so they link only from that day; before it they read "Being finalised".
 */
const policies = (live: boolean): { title: string; body: string; href: string | null; note?: string }[] => [
  { title: "Privacy Policy", body: "What personal information we collect, how we use and protect it, and your rights.", href: "/privacy" },
  { title: "Cookie Policy", body: "The cookies the site uses and how to turn them off.", href: "/cookies" },
  // Data Retention Policy: hidden for now (client, 18 Dec 2026). The page
  // stays ready at /data-retention but nothing links to it; to show it again,
  // put its card back here and its path back in src/app/sitemap.ts.
  {
    title: "Third Party Policy",
    body: "The service providers we work with and what they handle for us.",
    href: live ? "/third-party" : null,
    note: "Being finalised. Until it's published, see “Services we use” in our Privacy Policy.",
  },
];

/** Re-render hourly so the version label follows the 1 January switch. */
export const revalidate = 3600;

const ACCENT: Record<string, string> = {
  brand: "var(--color-les-teal)",
  artist: "var(--color-les-coral)",
  audience: "var(--color-les-lime)",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-16 md:py-24">
      <LegalTabs active="/terms" />
      <p className="les-eyebrow mt-6">{termsVersionLabel()}</p>
      <h1 className="mt-1 text-4xl text-[var(--color-ink)] md:text-5xl">Terms &amp; Policies</h1>
      <p className="mt-4 max-w-2xl text-[var(--color-ink-soft)]">
        Brands, artists &amp; event organisers, and audiences each agree to their own Terms of Service with Live En
        Synergy Ltd. Pick the one for you — you&apos;ll have accepted it when you created your account.
      </p>

      <h2 className="les-eyebrow mt-12">Terms of Service</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-3">
        {ALL_PARTY_TERMS.map((t) => (
          <section
            key={t.key}
            id={t.key}
            className="flex scroll-mt-24 flex-col rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-6"
            style={{ borderTopColor: ACCENT[t.key], borderTopWidth: 3 }}
          >
            <p className="text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase tracking-[0.16em]" style={{ color: ACCENT[t.key] }}>
              For {t.party.toLowerCase()}
            </p>
            <h3 className="les-poster mt-2 text-[length:calc((min(28px,var(--les-knee,9999px))_+_max(28px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[var(--color-ink)]">{t.title}</h3>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-ink-soft)]">In short</p>
            <ul className="mt-2 flex-1 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-ink-soft)]">
              {t.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <Link href={termsHref(t)} className="btn btn-ghost mt-6 h-11 justify-center">
              Read the full terms →
            </Link>
          </section>
        ))}
      </div>
      <p className="mt-3 text-xs text-[var(--color-ink-soft)]">
        The summaries are for convenience only; the full Terms of Service are what apply.
      </p>

      <h2 className="les-eyebrow mt-14">Policies</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {policies(newLegalInForce()).map((p) =>
          p.href ? (
            <Link
              key={p.title}
              href={p.href}
              className="les-lift rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-6 hover:border-[var(--color-les-lime)]"
            >
              <h3 className="font-semibold text-[var(--color-ink)]">{p.title} →</h3>
              <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{p.body}</p>
            </Link>
          ) : (
            <div key={p.title} className="rounded-2xl border border-dashed border-[var(--color-les-line)] p-6">
              <h3 className="font-semibold text-[var(--color-ink)]">{p.title}</h3>
              <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{p.body}</p>
              <p className="mt-3 text-xs text-[var(--color-ink-soft)]">
                {p.note}{" "}
                <Link href={p.title.startsWith("Third") ? "/privacy#services" : "/privacy"} className="text-[var(--color-les-lime)] underline">
                  Privacy Policy
                </Link>
              </p>
            </div>
          ),
        )}
      </div>

      <p className="mt-12 text-sm text-[var(--color-ink-soft)]">
        Questions about these terms:{" "}
        <a href="mailto:legal@liveensynergy.com" className="text-[var(--color-les-lime)] underline">
          legal@liveensynergy.com
        </a>
        . Live En Synergy Ltd, company number 17379119, 71-75 Shelton Street, Covent Garden, London, WC2H 9JQ.
      </p>
    </div>
  );
}
