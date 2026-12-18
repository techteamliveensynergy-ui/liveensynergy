import type { MetadataRoute } from "next";
import { publicOrigin } from "@/lib/public-origin";

/** Public pages are crawlable; signed-in and one-off flows aren't. */
export default function robots(): MetadataRoute.Robots {
  const origin = publicOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/onboarding", "/auth", "/api", "/order-forms", "/survey-preview", "/attend", "/u/", "/drafts"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
