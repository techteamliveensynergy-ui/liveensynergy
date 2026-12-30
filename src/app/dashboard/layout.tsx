import { redirect } from "next/navigation";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { FeedbackWidget } from "@/components/FeedbackWidget";
import { requireProfile } from "@/lib/profile";
import { needsGoogleCompletion } from "@/lib/google-auth";
import { createClient } from "@/lib/supabase/server";
import { navForRole } from "@/lib/dashboard-nav";
import { ROLE_LABELS } from "@/lib/constants";
import { PUBLIC_PROFILE_PATH } from "@/lib/public-profiles";
import { Suspense } from "react";
import { EmailConfirmedNotice } from "@/components/EmailConfirmedNotice";
import { VerifyEmailOverlay } from "@/components/VerifyEmailOverlay";
import { WelcomeTour } from "@/components/guide/WelcomeTour";
import { guideState } from "@/lib/brand-guide";
import { ViewerTimeZoneCookie } from "@/components/ViewerTimeZoneCookie";

const WORKSPACE_TABLE: Partial<
  Record<string, { table: string; name: string; category: string }>
> = {
  brand: { table: "brands", name: "brand_name", category: "product_category" },
  artist: { table: "artists", name: "artist_name", category: "category" },
  event: { table: "event_organisers", name: "event_name", category: "category" },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireProfile();

  // No profile row yet, or onboarding not finished → route to onboarding.
  if (!profile) redirect("/onboarding");
  // A Google sign-up that stopped before choosing a role / accepting the Terms.
  if (needsGoogleCompletion(user, profile)) redirect("/auth/complete?next=/dashboard");

  // Deactivated accounts can't use the dashboard.
  if (!profile.is_active) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--color-mist)] p-6">
        <div className="card max-w-md p-8 text-center">
          <div className="text-4xl" aria-hidden>
            🔒
          </div>
          <h1 className="mt-3 font-display text-xl font-bold text-[var(--color-ink)]">Account deactivated</h1>
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
            Your account has been deactivated. If you think this is a mistake,
            please contact the Live En Synergy team.
          </p>
          <form action="/auth/sign-out" method="post" className="mt-5">
            <button type="submit" className="btn btn-ghost">
              Sign out
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!profile.onboarding_completed) redirect(`/onboarding/${profile.role}`);

  // 0074: a non-admin account that hasn't opened its welcome email's link
  // sees the overlay instead of any page (the middleware keeps it on
  // /dashboard). `=== null` rather than falsy: an absent column means 0069
  // isn't applied, not that everyone is unverified.
  const emailUnverified = profile.role !== "admin" && profile.email_verified_at === null;

  const nav = navForRole(profile.role);

  const supabase = await createClient();

  // The sidebar's workspace card and unread count are independent — fetched
  // together rather than one after the other (one round trip, not two).
  const workspace = WORKSPACE_TABLE[profile.role];
  const [workspaceRes, unreadRes] = await Promise.all([
    workspace
      ? supabase
          .from(workspace.table)
          .select(`${workspace.name}, ${workspace.category}`)
          .eq("profile_id", profile.id)
          .maybeSingle<Record<string, string | null>>()
      : Promise.resolve({ data: null as Record<string, string | null> | null }),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_profile_id", profile.id)
      .is("read_at", null),
  ]);
  const workspaceName = workspace ? (workspaceRes.data?.[workspace.name] ?? undefined) : undefined;
  const workspaceSubtitle = workspace ? (workspaceRes.data?.[workspace.category] ?? undefined) : undefined;
  const unreadCount = unreadRes.count;

  // Audience and admin have no public page, so the card stays unlinked.
  const publicPath = PUBLIC_PROFILE_PATH[profile.role];
  const publicProfileHref = publicPath
    ? `/${publicPath}/${profile.id}`
    : null;


  return (
    <div className="les-site les-dash les-print-light min-h-screen bg-[var(--color-mist)] md:flex">
      <Sidebar
        nav={nav}
        roleLabel={ROLE_LABELS[profile.role]}
        userName={profile.full_name ?? "Your account"}
        userEmail={user.email ?? ""}
        workspaceName={workspaceName}
        workspaceSubtitle={workspaceSubtitle}
        publicProfileHref={publicProfileHref}
        unreadCount={unreadCount ?? 0}
      />
      <div className="flex-1">
        {/* pb-28 keeps the last row of any page clear of the fixed feedback
            tab in the bottom-right. Without it, a form whose Save button sits
            bottom-right — the profile editor at a narrower viewport, say —
            ends up underneath the tab, and the click lands on the wrong one. */}
        <main className="mx-auto max-w-5xl px-5 pb-28 pt-8">
          <Suspense fallback={null}>
            <EmailConfirmedNotice />
          </Suspense>
          {emailUnverified ? <VerifyEmailOverlay email={user.email ?? ""} /> : children}
        </main>
      </div>
      {/* Feedback tab on every dashboard page (3 Aug standup) — mounted in the
          layout rather than the root one so the public marketing pages, which
          are static and don't need it, stay that way. */}
      {!emailUnverified && <FeedbackWidget />}
      {/* Brand welcome cards, once per account (29 Dec 2026). */}
      {profile.role === "brand" && !emailUnverified && !guideState(user).tour && <WelcomeTour />}
      <ViewerTimeZoneCookie />
    </div>
  );
}
