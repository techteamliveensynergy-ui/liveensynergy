/**
 * The client's Version 1.1 legal documents dated 01 January 2027 (Master Terms
 * for brands, artists/organisers and audiences, and the full Privacy Policy)
 * are prepared in the code but show only from that day, so the site never
 * displays an effective date in the future. Until then the 17 October 2026
 * terms and the earlier privacy page stay live.
 *
 * "From that day" is the UK calendar date. The pages that read this are
 * revalidated hourly (`revalidate` on /terms, /terms/[party], /privacy) and the
 * terms version stamped at sign-up is read per request, so the switch happens
 * within the hour after midnight UK time without a redeploy.
 */
export const NEW_LEGAL_EFFECTIVE_DATE = "2027-01-01";

export function newLegalInForce(now: Date = new Date()): boolean {
  // en-CA formats as YYYY-MM-DD, so a string comparison is a date comparison.
  const ukDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now);
  return ukDate >= NEW_LEGAL_EFFECTIVE_DATE;
}
