/** "I'm messaging as" on the public contact form (0105). */
export const CONTACT_SENDER_TYPES = [
  { value: "brand", label: "Brand" },
  { value: "artist", label: "Artist or Event Organiser" },
  { value: "audience", label: "Audience member / Participant" },
] as const;

export type ContactSenderType = (typeof CONTACT_SENDER_TYPES)[number]["value"];

export function contactSenderLabel(value: string | null | undefined): string | null {
  return CONTACT_SENDER_TYPES.find((t) => t.value === value)?.label ?? null;
}
