import { redirect } from "next/navigation";

/**
 * Folded into /policies (Dec 2026 site redesign). Kept as a redirect because
 * consent screens, emails and old links point here.
 */
export default function PrivacyRedirect() {
  redirect("/policies#privacy");
}
