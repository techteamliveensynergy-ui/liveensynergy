import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime } from "@/lib/format";

/**
 * "Account on hold" (client, 1 Dec): a blocked account (is_active false, no
 * end date) or a suspended one (is_active false + suspended_until) can't sign
 * in, is signed out from any page, and is told so — with the date when it's a
 * suspension — on sign-in, "Forgot password" and the survey's emailed sign-in
 * link. An expired suspension is NOT on hold: it lifts itself on the next
 * sign-in (lift_expired_suspension(), 0061).
 */

export type AccountHold = { onHold: false } | { onHold: true; until: string | null };

export function holdMessage(until: string | null): string {
  return until
    ? `Your account is on hold until ${formatDateTime(until)} (UK time). You'll be able to sign in again then. If you think this is a mistake, please contact the Live·En·Synergy team.`
    : "Your account is on hold. Please contact the Live·En·Synergy team if you think this is a mistake.";
}

export function holdFromProfile(p: { is_active: boolean | null; suspended_until: string | null } | null): AccountHold {
  if (!p || p.is_active !== false) return { onHold: false };
  if (p.suspended_until) {
    // A suspension that has run its course lifts on the next sign-in.
    if (new Date(p.suspended_until).getTime() <= Date.now()) return { onHold: false };
    return { onHold: true, until: p.suspended_until };
  }
  return { onHold: true, until: null };
}

/** Is the account with this email on hold? Needs the service key; without it, "no". */
export async function accountHoldByEmail(email: string): Promise<AccountHold> {
  const service = createServiceClient();
  if (!service) return { onHold: false };
  const { data } = await service
    .from("profiles")
    .select("is_active, suspended_until")
    .ilike("email", email.trim().replace(/[\\%_]/g, (c) => `\\${c}`))
    .maybeSingle<{ is_active: boolean | null; suspended_until: string | null }>();
  return holdFromProfile(data);
}

/**
 * Mirror a block / suspension into Supabase Auth's own ban, so Supabase itself
 * refuses the password and Google sign-ins and stops refreshing the session —
 * an open tab loses access within the hour even if it never loads another
 * page. A suspension's ban ends a minute before suspended_until (our own check
 * covers that minute); restoring removes it. Never throws: the profile flag is
 * what the app enforces; this is the backstop.
 */
export async function syncAuthBan(
  userId: string,
  state: { active: true } | { active: false; until: string | null },
): Promise<void> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  let ban_duration = "none";
  if (!state.active) {
    if (state.until) {
      const minutes = Math.floor((new Date(state.until).getTime() - Date.now()) / 60_000) - 1;
      if (minutes < 1) return;
      ban_duration = `${minutes}m`;
    } else {
      ban_duration = "876000h"; // a block: until an admin restores access
    }
  }
  try {
    const { error } = await createAdminClient().auth.admin.updateUserById(userId, { ban_duration });
    if (error) console.error("[account-hold] auth ban not updated", error.message);
  } catch (err) {
    console.error("[account-hold] auth ban not updated", err);
  }
}
