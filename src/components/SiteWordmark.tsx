import Link from "next/link";

/**
 * The public site's poster wordmark (#82). The dashboard keeps <Logo />.
 * `mark={false}` leaves out the still icons — the footer shows the moving ones.
 */
export function SiteWordmark({ className = "", mark = true }: { className?: string; mark?: boolean }) {
  return (
    <Link
      href="/"
      className={`les-poster inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[16px] sm:gap-2.5 sm:text-[20px] leading-none tracking-tight text-[var(--color-les-lime)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {mark && <img src="/logo-mark.webp" alt="" width={74} height={32} className="h-5 w-auto sm:h-8" />}
      LIVE EN SYNERGY
    </Link>
  );
}
