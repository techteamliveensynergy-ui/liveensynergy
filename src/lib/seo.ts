import type { Metadata } from "next";

/**
 * Search titles, descriptions and canonical URLs for the public pages, from the
 * client's "Website Search Title & Google Indexing" brief (14 Dec 2026). Titles
 * are absolute — the brief gives each one in full, brand included — so the root
 * layout's "%s | Live En Synergy" template doesn't double the name.
 */
export const SITE_NAME = "Live En Synergy";

export const SITE_TITLE = "Live En Synergy | Where Brands, Artists & Audiences Win Together";

export const SITE_DESCRIPTION =
  "Live En Synergy connects brands, artists and audiences through interactive surveys, audience insights and brand-funded incentives that encourage participation in live events.";

export function pageMetadata({
  path,
  title,
  description,
}: {
  path: string;
  title: string;
  description: string;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    // Next merges metadata shallowly, so openGraph is restated in full here
    // rather than inheriting siteName/locale from the root layout.
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: "en_GB", type: "website" },
    twitter: { card: "summary", title, description },
  };
}
