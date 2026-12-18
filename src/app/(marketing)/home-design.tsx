import type { CSSProperties } from "react";

/**
 * Shared bits of the Dec 2026 homepage design (Figma Make export kept in
 * Figma/Figma/Homepage (Dec 2026 Figma Make)/app/App.tsx): its palette, the
 * poster font, and its decorative line drawings. Used by page.tsx and
 * HomeEvents.tsx.
 */

export const TEAL = "#2DD4BF";
export const YELLOW = "#D4F040";
export const CORAL = "#FF3C5A";
export const PINK = "#F9A8C9";
export const CREAM = "#F2EFE4";
export const MUTED = "#7A8C7A";

/** Big Shoulders Display, as the design sets it inline. */
export const poster: CSSProperties = { fontFamily: "var(--font-poster)" };

/**
 * A design font size run through the public text scale (.les-public in
 * globals.css: 80%, and above 32px only 63% of each extra pixel), so this
 * page shrinks with the rest of the site. Outside .les-public it is `v`.
 */
export const fs = (v: string) =>
  `calc((min(${v},var(--les-knee,9999px)) + max(${v} - var(--les-knee,9999px),0px) * var(--les-head,1)) * var(--les-type,1))`;

export function SvgMic({ color, size = 44 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size * 1.5} viewBox="0 0 44 66" fill="none" aria-hidden>
      <rect x="15" y="2" width="14" height="28" rx="7" stroke={color} strokeWidth="2.5" />
      <path d="M8 30c0 7.732 6.268 14 14 14s14-6.268 14-14" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="22" y1="44" x2="22" y2="58" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="13" y1="58" x2="31" y2="58" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function SvgStar({ color, size = 56 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden>
      <path
        d="M28 4l5.8 17.8H52L38.1 32l5.8 17.8L28 40.1 12.1 49.8l5.8-17.8L4 21.8h18.2z"
        stroke={color}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SvgWave({ color }: { color: string }) {
  const bars = [28, 16, 36, 10, 42, 20, 34, 14, 38, 8];
  return (
    <svg width="88" height="48" viewBox="0 0 88 48" fill="none" aria-hidden>
      {bars.map((h, i) => (
        <rect key={i} x={i * 9} y={(48 - h) / 2} width="5" height={h} rx="2.5" fill={color} opacity="0.7" />
      ))}
    </svg>
  );
}

export function SvgTicket({ color, size = 64 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.55} viewBox="0 0 64 36" fill="none" aria-hidden>
      <path
        d="M4 10a6 6 0 0 0 0 16V28a2 2 0 0 0 2 2h52a2 2 0 0 0 2-2V26a6 6 0 0 0 0-12V8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2z"
        stroke={color}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <line x1="24" y1="6" x2="24" y2="30" stroke={color} strokeWidth="2" strokeDasharray="3 3" />
    </svg>
  );
}

export function SvgSpotlight({ color }: { color: string }) {
  return (
    <svg width="48" height="64" viewBox="0 0 48 64" fill="none" aria-hidden>
      <circle cx="24" cy="12" r="10" stroke={color} strokeWidth="2.5" />
      <path d="M12 22L4 60M36 22l8 38" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      <path d="M12 22l24 0" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Simple line icons standing in for the design's lucide icons (the site
 *  doesn't ship lucide-react). 24×24, stroke = currentColor. */
const ICON_PATHS: Record<string, string> = {
  mic: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3",
  building: "M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18zM6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  ticket: "M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2zM13 5v2M13 17v2M13 11v2",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  zap: "M13 2 3 14h9l-1 8 10-12h-9l1-8z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  arrow: "M5 12h14M12 5l7 7-7 7",
};

export function Icon({ name, size = 22, className, style }: { name: keyof typeof ICON_PATHS; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
      style={style}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
