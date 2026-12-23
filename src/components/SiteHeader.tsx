import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SiteWordmark } from "./SiteWordmark";
import { MobileNav } from "./MobileNav";

/** Desktop header links (Figma site nav, Nov 2026). About and Contact live in
 *  the footer and the mobile menu (MORE_MOBILE), which shows below `lg`. */
const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/brands", label: "Brands" },
  { href: "/artists", label: "Artists & Organisers" },
  { href: "/audience", label: "Audiences" },
  { href: "/events", label: "Events" },
];
const MORE_MOBILE = [
  { href: "/packages", label: "Packages" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Public site header with auth-aware CTAs (dark theme, #82). */
export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-les-line)] bg-[var(--color-les-ink)]/90 backdrop-blur">
      <div className="relative mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-3 py-4 sm:gap-3 sm:px-5 md:px-10">
        <SiteWordmark />
        <nav className="hidden items-center gap-6 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[13px] text-[var(--color-les-muted)] transition-colors hover:text-[var(--color-les-lime)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Link href="/dashboard" className="btn btn-primary">
              Dashboard
            </Link>
          ) : (
            <>
              {/* Wrapped: `.btn` is unlayered and would beat `hidden`. */}
              <span className="hidden sm:block">
                <Link href="/auth/sign-in" className="btn btn-ghost">
                  Sign in
                </Link>
              </span>
              <Link href="/auth/sign-up" className="btn btn-primary whitespace-nowrap">
                Join us
              </Link>
            </>
          )}
          <MobileNav items={user ? [...NAV, ...MORE_MOBILE] : [...NAV, ...MORE_MOBILE, { href: "/auth/sign-in", label: "Sign in" }]} />
        </div>
      </div>
    </header>
  );
}
