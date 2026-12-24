/** The footer's social media links (0148), set by admins. */
export const SOCIAL_PLATFORMS = [
  { key: "x", label: "X", example: "x.com/yourname", hosts: ["x.com", "twitter.com"] },
  { key: "instagram", label: "Instagram", example: "instagram.com/yourname", hosts: ["instagram.com"] },
  { key: "linkedin", label: "LinkedIn", example: "linkedin.com/company/yourname", hosts: ["linkedin.com"] },
  { key: "youtube", label: "YouTube", example: "youtube.com/@yourname", hosts: ["youtube.com", "youtu.be"] },
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]["key"];
export type SocialLinks = Partial<Record<SocialPlatform, string>>;

export function toSocialLinks(rows: { platform: string; url: string }[] | null): SocialLinks {
  const links: SocialLinks = {};
  for (const p of SOCIAL_PLATFORMS) {
    const url = rows?.find((r) => r.platform === p.key)?.url;
    // Only ever render a web address as a link.
    if (url && /^https?:\/\//i.test(url)) links[p.key] = url;
  }
  return links;
}
