import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { renderLegalDoc } from "@/lib/legal-doc";
import { newLegalInForce } from "@/lib/legal-versions";
import { pageMetadata } from "@/lib/seo";
import dataRetention2027 from "@/content/legal/data-retention-2027";

// Hidden for now (client, 18 Dec 2026): the page is ready but nothing links to
// it, it is out of the sitemap, and search engines are asked not to list it.
// To show it, drop `robots` here and restore its card on /terms and its path
// in src/app/sitemap.ts.
export const metadata = {
  ...pageMetadata({
    path: "/data-retention",
    title: "Data Retention Policy | Live En Synergy",
    description: "How long Live En Synergy keeps each type of personal information and business record, and how it is deleted or anonymised.",
  }),
  robots: { index: false, follow: false },
};

/** Re-render hourly so the page appears on 01 January 2027 without a redeploy. */
export const revalidate = 3600;

/**
 * The client's Data Retention and Disposal Schedule (Version 1.1, dated 01 January 2027), listed under
 * Policies on the /terms hub. Like the other Version 1.1 documents it is
 * shown only from that UK date (src/lib/legal-versions.ts), so the site never
 * displays an effective date in the future; until then the hub marks it as
 * being finalised and this route 404s.
 */
export default function Page() {
  if (!newLegalInForce()) notFound();
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
      <LegalDocument
        doc={renderLegalDoc(dataRetention2027)}
        eyebrow="Policies"
        title="Data Retention and Disposal Schedule"
        nav={
          <Link href="/terms" className="text-xs font-semibold text-[var(--color-les-lime)] underline">
            ← Terms &amp; Policies
          </Link>
        }
        contactLine="Questions about this policy:"
      />
    </div>
  );
}
