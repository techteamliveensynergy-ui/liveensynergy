import type { Metadata } from "next";
import localFont from "next/font/local";
import { publicOrigin } from "@/lib/public-origin";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/seo";
import "./globals.css";

/*
 * Fonts are self-hosted from the @fontsource packages (WOFF2 files shipped in
 * node_modules), not fetched from Google at build time. next/font/google
 * downloads CSS from fonts.googleapis.com on every build, and when that
 * response came back unparseable the whole deploy failed with
 * "TypeError: Cannot read properties of null (reading '1')" (preview deploy of
 * 074e814). A font CDN hiccup must never be able to stop a release.
 */
const albertSans = localFont({
  src: "../../node_modules/@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2",
  weight: "300 700",
  variable: "--font-albert-sans",
  display: "swap",
});

const dmSans = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-opsz-normal.woff2",
  // opsz+wght variable file (as Google serves DM Sans): weights 100–1000 and optical sizing, so text widths match the Figma designs.
  weight: "100 1000",
  variable: "--font-dm-sans",
  display: "swap",
});

// The public site's poster headings (the Figma site design, #82). Must be the
// Display cut: the Figma Make designs load "Big Shoulders Display" from Google.
// The merged "Big Shoulders" family draws ~8% wider and ~17% taller at the same
// font-size, which made every poster heading bigger than the design (client,
// 18 Dec: "everything is looking very big").
const bigShoulders = localFont({
  src: [
    {
      // How It Works headings are font-bold (700) in its design.
      path: "../../node_modules/@fontsource/big-shoulders-display/files/big-shoulders-display-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/big-shoulders-display/files/big-shoulders-display-latin-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/big-shoulders-display/files/big-shoulders-display-latin-900-normal.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-big-shoulders",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

// The Live En Synergy wordmark (client, 27 Nov: "Live En Synergy font — Barrio").
// Self-hosted like the others; used only for the logo and a few brand moments.
const barrio = localFont({
  src: "../../node_modules/@fontsource/barrio/files/barrio-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-barrio",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

const playfairDisplay = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2",
      weight: "400 900",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-italic.woff2",
      weight: "400 900",
      style: "italic",
    },
  ],
  variable: "--font-playfair",
  display: "swap",
});

// Two display faces used by individual public pages in the Dec 2026 Figma
// Make designs: Barlow Condensed (How it works). Barrio is loaded above.
const barlowCondensed = localFont({
  src: [
    { path: "../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2", weight: "800", style: "normal" },
    { path: "../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-900-normal.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-barlow-condensed",
  display: "swap",
});


export const metadata: Metadata = {
  // Absolute URLs for canonical links and Open Graph (L5: the origin users browse).
  metadataBase: new URL(publicOrigin()),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, locale: "en_GB", type: "website", title: SITE_TITLE, description: SITE_DESCRIPTION },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${albertSans.variable} ${dmSans.variable} ${playfairDisplay.variable} ${bigShoulders.variable} ${barlowCondensed.variable} ${barrio.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
