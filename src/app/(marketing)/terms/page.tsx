import { redirect } from "next/navigation";

/**
 * Folded into /policies (Dec 2026 site redesign). Kept as a redirect because
 * consent screens, emails and old links point here.
 * No fragment on the target, so a
 * link such as /terms#artist keeps its own anchor through the redirect.
 */
export default function TermsRedirect() {
  redirect("/policies");
}
