import Link from "next/link";

/** The public site's poster wordmark (#82). The dashboard keeps <Logo />. */
export function SiteWordmark({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`les-poster inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[20px] leading-none tracking-tight text-[var(--color-les-lime)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.webp" alt="" width={74} height={32} className="h-6 w-auto sm:h-8" />
      LIVE EN SYNERGY
    </Link>
  );
}
