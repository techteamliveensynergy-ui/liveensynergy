/** "I'm messaging as" on the contact form (0132). */
export const CONTACT_SENDER_TYPES = [
  { value: "brand", label: "Brand" },
  { value: "artist", label: "Artist or Event Organiser" },
  { value: "audience", label: "Audience member / Participant" },
] as const;

export type ContactSenderType = (typeof CONTACT_SENDER_TYPES)[number]["value"];

export const contactSenderLabel = (v: string | null | undefined) =>
  CONTACT_SENDER_TYPES.find((t) => t.value === v)?.label ?? null;

/** A signed-in account's role, as a contact-form default. */
export function senderTypeForRole(role: string | null | undefined): ContactSenderType | null {
  if (role === "brand") return "brand";
  if (role === "artist" || role === "event") return "artist";
  if (role === "audience") return "audience";
  return null;
}
