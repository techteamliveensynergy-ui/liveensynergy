import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalTabs } from "@/components/LegalTabs";
import { renderLegalDoc, type TocEntry } from "@/lib/legal-doc";
import { ALL_PARTY_TERMS, termsHref } from "@/lib/terms";
import brandTerms from "@/content/legal/brand-terms";
import artistTerms from "@/content/legal/artist-terms";
import audienceTerms from "@/content/legal/audience-terms";

/**
 * One party's full Terms of Service (/terms/brands|artists|audience). The text
 * is the client's .docx, generated into src/content/legal by
 * scripts/legal-docx-to-ts.py — regenerate there, don't edit here.
 */

const SOURCES: Record<string, string> = { brands: brandTerms, artists: artistTerms, audience: audienceTerms };

/** Only the three documents exist; any other slug gets the 404 page (noindex).
 *  Like every (marketing) page, the status is 200 because loading.tsx streams. */
export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_PARTY_TERMS.map((t) => ({ party: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ party: string }> }) {
  const { party } = await params;
  const t = ALL_PARTY_TERMS.find((p) => p.slug === party);
  return t ? { title: t.title } : {};
}

export default async function PartyTermsPage({ params }: { params: Promise<{ party: string }> }) {
  const { party } = await params;
  const terms = ALL_PARTY_TERMS.find((p) => p.slug === party);
  const source = SOURCES[party];
  if (!terms || !source) notFound();
  const doc = renderLegalDoc(source);

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
      <LegalTabs active="/terms" />
      <nav aria-label="Other terms" className="mt-6 flex flex-wrap gap-2 text-xs">
        <Link href="/terms" className="text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]">
          All terms &amp; policies
        </Link>
        {ALL_PARTY_TERMS.map((t) => (
          <span key={t.key} className="flex items-center gap-2">
            <span aria-hidden className="text-[var(--color-ink-soft)]">·</span>
            {t.slug === party ? (
              <span aria-current="page" className="font-semibold text-[var(--color-les-lime)]">
                {t.party}
              </span>
            ) : (
              <Link href={termsHref(t)} className="text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]">
                {t.party}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <header className="mt-8 border-b border-[var(--color-les-line)] pb-8">
        <p className="les-eyebrow">Terms of Service · {terms.party}</p>
        <h1 className="mt-2 text-4xl text-[var(--color-ink)] md:text-6xl">{terms.title}</h1>
        <p className="mt-3 text-sm text-[var(--color-ink-soft)]">
          {[doc.version && `Version ${doc.version}`, doc.updated && `Last updated ${doc.updated}`, "Live En Synergy Ltd"]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="mt-6 rounded-xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-ink-soft)]">In short</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--color-ink-soft)]">
            {terms.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--color-ink-soft)]/80">This summary is for convenience; the terms below are what apply.</p>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[260px_1fr]">
        {/* Contents — collapsed on phones, a sticky column on desktop */}
        <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
          <details className="rounded-xl border border-[var(--color-les-line)] p-4 lg:hidden">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">
              Contents ({doc.toc.length})
            </summary>
            <Toc entries={doc.toc} />
          </details>
          <nav aria-label="Contents" className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">Contents</p>
            <Toc entries={doc.toc} />
          </nav>
        </aside>

        <article className="legal-prose min-w-0" dangerouslySetInnerHTML={{ __html: doc.html }} />
      </div>

      <p className="mt-16 border-t border-[var(--color-les-line)] pt-6 text-sm text-[var(--color-ink-soft)]">
        Questions about these terms:{" "}
        <a href="mailto:legal@liveensynergy.com" className="text-[var(--color-les-lime)] underline">
          legal@liveensynergy.com
        </a>
      </p>
    </div>
  );
}

function Toc({ entries }: { entries: TocEntry[] }) {
  return (
    <ol className="mt-3 space-y-1 text-sm">
      {entries.map((e) => (
        <li key={e.id} className={e.level === 3 ? "pl-3" : "mt-3 first:mt-0"}>
          <a
            href={`#${e.id}`}
            className={`block py-0.5 hover:text-[var(--color-les-lime)] ${
              e.level === 2 ? "font-semibold text-[var(--color-ink)]" : "text-[var(--color-ink-soft)]"
            }`}
          >
            {e.text}
          </a>
        </li>
      ))}
    </ol>
  );
}
