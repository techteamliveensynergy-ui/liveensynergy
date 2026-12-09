/**
 * The site's public origin for absolute links in the sitemap and robots.txt —
 * no request needed. NEXT_PUBLIC_SITE_URL must be the origin real users browse
 * (L5); on Vercel without it, the production domain.
 */
export function publicOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured && !/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(configured)) return configured;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return configured || "http://localhost:3000";
}
