import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { renderLegalDoc } from "@/lib/legal-doc";
import { newLegalInForce } from "@/lib/legal-versions";
import { pageMetadata } from "@/lib/seo";
import thirdParty2027 from "@/content/legal/third-party-2027";

export const metadata = pageMetadata({
  path: "/third-party",
  title: "Third Party Policy | Live En Synergy",
  description: "The third-party technology providers Live En Synergy uses to run the platform, and what each one handles.",
});

/** Re-render hourly so the page appears on 01 January 2027 without a redeploy. */
export const revalidate = 3600;

/**
 * The client's Technology Supplier Register (Version 1.1, dated 01 January 2027), listed under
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
        doc={renderLegalDoc(thirdParty2027)}
        eyebrow="Policies"
        title="Technology Supplier Register"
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
