import type { Role } from "./constants";
import { newLegalInForce } from "./legal-versions";

/**
 * Terms of Service, one agreement per party (3 Aug standup — a brand, an
 * artist and an audience member agree to materially different things).
 *
 * The full documents are the client's Master Terms of Service (v1.1, 17 Oct
 * 2026), generated into src/content/legal/*.ts by scripts/legal-docx-to-ts.py
 * and shown at /terms/<slug>. The `points` below are the short summary next
 * to the sign-up checkbox; they paraphrase the full terms (clause numbers in
 * the comments) and must be re-checked whenever the documents change.
 */

/**
 * Bumped whenever the terms change. Stamped onto `profiles.terms_version` at
 * sign-up (and logged in consent_records), so it's possible to tell who agreed
 * to which revision. "2026-10-17" = Master Terms v1.1 as first published;
 * "2027-01-01" = the 01 January 2027 update (src/lib/legal-versions.ts), which
 * takes over on that date. Accounts that accepted an earlier version keep
 * their old stamp; asking them to re-accept is a separate (client/legal)
 * decision — see Audience Terms 22.4.
 *
 * Functions, not constants: a warm server instance must notice the date change.
 */
export function currentTermsVersion(): string {
  return newLegalInForce() ? "2027-01-01" : "2026-10-17";
}
/** The date line on the Terms & Policies page only (client, 22 Dec 2026). What
 *  people accept, and its stamp, is currentTermsVersion(). */
export function termsVersionLabel(): string {
  return newLegalInForce() ? "Version 1.1 · 01 January 2027" : "Version 1.1 · Last updated 15 December 2026";
}

export type PartyKey = "brand" | "artist" | "audience";

export interface PartyTerms {
  /** Anchor on /terms, and the key used for lookups. */
  key: PartyKey;
  /** URL segment of the full document: /terms/<slug>. */
  slug: "brands" | "artists" | "audience";
  /** How the agreement names this party. */
  party: string;
  /** Full document title. */
  title: string;
  points: string[];
}

export const PARTY_TERMS: Record<PartyKey, PartyTerms> = {
  brand: {
    key: "brand",
    slug: "brands",
    party: "Brands",
    title: "Brand Terms of Service",
    points: [
      // 2, 15.2
      "Each campaign is agreed through a Campaign Order Form. The campaign fee (plus VAT) is payable in full once the Order Form is accepted, before the campaign goes live.",
      // 11.1
      "Estimated response numbers are planning estimates, not guaranteed minimums; Live En Synergy decides response validity under its quality checks.",
      // 3, 8
      "Your agreement is with Live En Synergy, not directly with the artist or event organiser, and we coordinate the campaign between you.",
      // 14, 18
      "You receive anonymised survey data and campaign reporting — never participants' names or contact details — under UK GDPR and the data protection schedule.",
    ],
  },
  artist: {
    key: "artist",
    slug: "artists",
    party: "Artists & Event Organisers",
    title: "Artist & Event Organiser Terms of Service",
    // A getter so the form's name follows the date switch at request time.
    get points() {
      return [
      // 6, 11.1
      `Each campaign is set out in an ${newLegalInForce() ? "Artist / Event" : "Artist / Organiser"} Fulfilment Form: the event, the agreed promotion and the reward set-up. You confirm and carry out what it lists.`,
      // 9, 10
      "You configure the agreed discount codes (or other reward) on your ticketing platform and keep event details accurate and up to date.",
      // 14.1, 14.3
      "Unless agreed otherwise, we pay you per valid participation for which a reward is issued — whether or not the code is later redeemed. Posting promotion alone isn't paid separately.",
      // 13.1, 19
      "Response numbers and ticket sales aren't guaranteed, and you don't receive individual survey answers.",
      ];
    },
  },
  audience: {
    key: "audience",
    slug: "audience",
    party: "Audience & Participants",
    title: "Audience & Participant Terms of Service",
    points: [
      // 3.1, 3.4
      "You must be 18 or over, give accurate details and keep to one account.",
      // 6.1–6.4
      "Your survey answers must be genuine — duplicate, automated or fabricated responses can be rejected.",
      // 5.6, 7.1, 7.4
      "Rewards such as ticket discount codes are subject to each campaign's rules, availability and response checks. They aren't cash and don't guarantee a ticket.",
      // 12, 15, 14.3
      "Event check-in and marketing emails are optional. Brands never receive your name or contact details.",
    ],
  },
};

/**
 * Which set of terms applies to a role. Event organisers were merged into the
 * artist category, and both agree to the same terms.
 */
export function termsForRole(role: Role | ""): PartyTerms | null {
  if (role === "brand") return PARTY_TERMS.brand;
  if (role === "artist" || role === "event") return PARTY_TERMS.artist;
  if (role === "audience") return PARTY_TERMS.audience;
  return null;
}

export const termsHref = (t: PartyTerms) => `/terms/${t.slug}`;

export const ALL_PARTY_TERMS = [PARTY_TERMS.brand, PARTY_TERMS.artist, PARTY_TERMS.audience];
