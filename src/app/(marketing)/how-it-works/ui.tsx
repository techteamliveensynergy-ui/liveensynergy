import type { ReactNode } from "react";

/** Line icons from the How It Works design. Decorative: always aria-hidden. */
const PATHS: Record<string, ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  diagonal: <path d="M6 18 18 6M6 6h12v12" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7v1" />
    </>
  ),
  chart: <path d="M4 20V9h5v11M9 20V4h5v16M14 20V12h5v8M3 20h18" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M2 21v-3a7 7 0 0 1 14 0v3M16 4a3 3 0 0 1 0 6M19 14a5 5 0 0 1 3 5v2" />
    </>
  ),
  layers: (
    <>
      <rect x="3" y="3" width="10" height="10" rx="2" />
      <rect x="11" y="11" width="10" height="10" rx="2" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 4v6c0 4-5 7-8 9-3-2-8-5-8-9V7l8-4Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
};

export function HiwIcon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-5 w-5 shrink-0 ${className}`}
      aria-hidden="true"
    >
      {PATHS[name] ?? PATHS.arrow}
    </svg>
  );
}

/** The design's eyebrow: a small square, then a heavy tracked uppercase label. */
export function HiwEyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`flex items-center gap-3 text-xs font-black uppercase tracking-[calc((min(3.84px,var(--les-knee,9999px))_+_max(3.84px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-les-lime ${className}`}
    >
      <span className="h-1.5 w-1.5 bg-current" aria-hidden="true" />
      {children}
    </p>
  );
}
