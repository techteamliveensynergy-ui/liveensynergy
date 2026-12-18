import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalTabs } from "@/components/LegalTabs";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { renderLegalDoc } from "@/lib/legal-doc";
import { newLegalInForce } from "@/lib/legal-versions";
import { ALL_PARTY_TERMS, termsHref } from "@/lib/terms";
import brandTerms from "@/content/legal/brand-terms";
import artistTerms from "@/content/legal/artist-terms";
import audienceTerms from "@/content/legal/audience-terms";
import brandTerms2027 from "@/content/legal/brand-terms-2027";
import artistTerms2027 from "@/content/legal/artist-terms-2027";
import audienceTerms2027 from "@/content/legal/audience-terms-2027";

/**
 * One party's full Terms of Service (/terms/brands|artists|audience). The text
 * is the client's .docx, generated into src/content/legal by
 * scripts/legal-docx-to-ts.py — regenerate there, don't edit here.
 */

const CURRENT: Record<string, string> = { brands: brandTerms, artists: artistTerms, audience: audienceTerms };
// The 01 January 2027 update, prepared early and shown from that day (legal-versions.ts).
const FROM_2027: Record<string, string> = { brands: brandTerms2027, artists: artistTerms2027, audience: audienceTerms2027 };

/** Re-render hourly so the 1 January switch happens without a redeploy. */
export const revalidate = 3600;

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
  const source = (newLegalInForce() ? FROM_2027 : CURRENT)[party];
  if (!terms || !source) notFound();
  const doc = renderLegalDoc(source);

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
      <LegalTabs active="/terms" />
      <LegalDocument
        doc={doc}
        eyebrow={`Terms of Service · ${terms.party}`}
        title={terms.title}
        summary={terms.points}
        contactLine="Questions about these terms:"
        nav={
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
        }
      />
    </div>
  );
}
