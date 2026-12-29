import Link from "next/link";

/**
 * The public site's wordmark (#82), set in Barrio like <Logo /> on the sign-in
 * screens and the dashboard (client, 29 Dec 2026 — it was the poster face).
 * `mark={false}` leaves out the still icons — the footer shows the moving ones.
 * Barrio draws wider than the poster face did, so below 360px the mark and the
 * text step down a size: at 16px the menu button was pushed off a 320px screen.
 */
export function SiteWordmark({ className = "", mark = true }: { className?: string; mark?: boolean }) {
  return (
    <Link
      href="/"
      className={`font-wordmark inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12px] uppercase min-[360px]:gap-1.5 min-[360px]:text-[16px] sm:gap-2.5 sm:text-[20px] leading-none text-[var(--color-les-lime)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {mark && <img src="/logo-mark.webp" alt="" width={74} height={32} className="h-4 w-auto min-[360px]:h-5 sm:h-8" />}
      LIVE EN SYNERGY
    </Link>
  );
}
