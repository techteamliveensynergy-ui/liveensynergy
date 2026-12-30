"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { NAV_DRAWER_EVENT } from "@/lib/nav-drawer";
import { EXACT_NAV_HREFS, type NavItem } from "@/lib/dashboard-nav";

interface SidebarProps {
  nav: NavItem[];
  roleLabel: string;
  userName: string;
  userEmail: string;
  workspaceName?: string;
  workspaceSubtitle?: string;
  /**
   * Public profile URL for this workspace. Set for artist / brand / organiser
   * accounts; absent for audience and admin, who have no public page.
   */
  publicProfileHref?: string | null;
  /** Unread in-app notifications, badged on the Notifications entry. */
  unreadCount?: number;
}

/**
 * Responsive dashboard navigation. Fixed rail on desktop, slide-in drawer
 * with a hamburger toggle on mobile.
 */
export function Sidebar({
  nav,
  roleLabel,
  userName,
  userEmail,
  workspaceName,
  workspaceSubtitle,
  publicProfileHref,
  unreadCount = 0,
}: SidebarProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onDrawer = (e: Event) => setOpen((e as CustomEvent<boolean>).detail);
    window.addEventListener(NAV_DRAWER_EVENT, onDrawer);
    return () => window.removeEventListener(NAV_DRAWER_EVENT, onDrawer);
  }, []);

  // Only the closest match lights up: on /dashboard/admin/campaigns/intake
  // that's "Campaign requests", not also "Campaigns live" above it.
  const matches = (href: string) =>
    EXACT_NAV_HREFS.has(href)
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  // Each item competes with its longest matching prefix — its own href or
  // an alsoActiveFor alias — so an alias beats a shorter parent href.
  const activeHref = nav
    .map((item) => ({
      href: item.href,
      len: Math.max(-1, ...[item.href, ...(item.alsoActiveFor ?? [])].filter(matches).map((p) => p.length)),
    }))
    .filter((m) => m.len >= 0)
    .sort((a, b) => b.len - a.len)[0]?.href;
  const isActive = (href: string) => href === activeHref;

  const navList = (
    // min-h-0 + overflow so a long nav (artist: 11 items) scrolls inside the
    // rail instead of pushing the account block — and its Sign out button —
    // below the fold or, in the phone drawer, off the screen entirely.
    <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          data-nav-href={item.href}
          onClick={() => setOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
            isActive(item.href)
              ? "bg-[var(--color-les-lime)] text-[var(--color-les-ink)]"
              : "text-[var(--color-les-muted)] hover:bg-[var(--color-les-panel)] hover:text-[var(--color-les-cream)]"
          }`}
        >
          <span aria-hidden>{item.icon}</span>
          <span className="flex-1">{item.label}</span>
          {item.href === "/dashboard/notifications" && unreadCount > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isActive(item.href)
                  ? "bg-black/15 text-[var(--color-les-ink)]"
                  : "bg-[var(--color-les-lime)] text-[var(--color-les-ink)]"
              }`}
              aria-label={`${unreadCount} unread`}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );

  /**
   * The workspace identity block. Links through to the public profile when the
   * role has one, so the icon is a route to "how everyone else sees me" rather
   * than decoration (asked for in the 27 Jul standup).
   */
  function WorkspaceCard({
    name,
    subtitle,
    href,
    onNavigate,
  }: {
    name: string;
    subtitle: string;
    href?: string | null;
    onNavigate: () => void;
  }) {
    const inner = (
      <>
        <div className="font-wordmark grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--color-les-lime)] text-lg text-[var(--color-les-ink)]">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[var(--color-les-cream)]">
            {name}
          </p>
          <p className="truncate text-[11px] text-[var(--color-les-muted)]">
            {subtitle}
          </p>
        </div>
      </>
    );

    const base =
      "flex items-center gap-2.5 rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-2.5";

    if (!href) return <div className={base}>{inner}</div>;

    return (
      <Link
        href={href}
        onClick={onNavigate}
        title={`View ${name}'s public profile`}
        className={`${base} transition hover:border-[var(--color-les-lime)]/60`}
      >
        {inner}
        <span
          aria-hidden
          className="ml-auto shrink-0 text-xs text-[var(--color-les-muted)]"
        >
          ↗
        </span>
      </Link>
    );
  }

  const account = (
    <div className="border-t border-[var(--color-les-line)] p-4">
      <p className="truncate text-sm font-semibold text-[var(--color-les-cream)]">{userName}</p>
      <p className="truncate text-xs text-[var(--color-les-muted)]">
        {userEmail}
      </p>
      <form action="/auth/sign-out" method="post" className="mt-3">
        <button type="submit" className="btn btn-ghost w-full text-sm">
          Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="les-site les-chrome flex items-center justify-between border-b border-[var(--color-les-line)] px-4 py-3 md:hidden">
        <Logo light />
        <button
          type="button"
          aria-label="Toggle navigation"
          className="btn btn-ghost px-3 py-2"
          onClick={() => setOpen((v) => !v)}
        >
          ☰
        </button>
      </div>

      {/* Mobile drawer overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`les-site les-chrome fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--color-les-line)] transition-transform md:sticky md:top-0 md:z-auto md:h-screen md:shrink-0 md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Logo light />
        </div>
        <div className="px-5 pb-4">
          {workspaceName ? (
            <WorkspaceCard
              name={workspaceName}
              subtitle={workspaceSubtitle || roleLabel}
              href={publicProfileHref}
              onNavigate={() => setOpen(false)}
            />
          ) : (
            <span className="chip">{roleLabel}</span>
          )}
        </div>
        {navList}
        {account}
      </aside>
    </>
  );
}
