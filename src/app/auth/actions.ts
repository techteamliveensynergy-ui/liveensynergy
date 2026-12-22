"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/urls";
import { siteUrl } from "@/lib/site-url";
import { sendPasswordResetEmail, sendSignInLinkEmail, SURVEY_RETURN_RE } from "@/lib/password-reset";
import { accountHoldByEmail, holdFromProfile, holdMessage } from "@/lib/account-hold";
import { ROLE_LABELS, SIGNUP_ROLE_OPTIONS, type Role, type SignupRole } from "@/lib/constants";
import { currentTermsVersion } from "@/lib/terms";
import { notify, notifyAdmins } from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendVerificationEmail } from "@/lib/email-verification";
import { callerIpHash } from "@/lib/survey-abuse";
import { passwordProblem } from "@/lib/password";
import { googleSignInEnabled } from "@/lib/google-auth";
import { signupRoleOrNull } from "@/lib/google-signin";

export interface AuthState {
  error?: string;
  message?: string;
  /** Set when sign-in failed only because the address isn't confirmed yet,
   *  so the form can offer to resend the confirmation email. */
  unconfirmedEmail?: string;
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "") as SignupRole;
  // Carried from a public survey's "join & register" CTA
  // (src/app/survey/[templateId]/PublicSurveyForm.tsx) — a sponsored_events
  // reference, not a URL, so it survives the email-confirmation round trip
  // via raw_user_meta_data rather than a query param. Resolved and consumed
  // by saveAudience() (src/app/onboarding/actions.ts) once onboarding
  // completes.
  const pendingEventReference = String(formData.get("event") ?? "").trim() || null;
  // Came from a survey (Testing notes 7 Nov): the welcome email's link and the
  // page after sign-up both go back to it, not to profile set-up.
  const surveyReturn = safeRedirectPath(String(formData.get("redirectTo") ?? ""), "");
  const returnToSurvey = surveyReturn.startsWith("/survey/") ? surveyReturn : null;

  if (!fullName || !email || !password) {
    return { error: "Please fill in your name, email and password." };
  }
  // Only the three sign-up cards. `event` stays in ROLES for accounts created
  // before the 3 Aug merge, but a new organiser signs up as an artist — a
  // ?role=event link used to create a fresh legacy account.
  if (!SIGNUP_ROLE_OPTIONS.some((o) => o.value === role)) {
    return {
      error:
        "Please choose whether you're a brand, an artist / event organiser, or an audience member.",
    };
  }
  const passwordError = passwordProblem(password);
  if (passwordError) return { error: passwordError };
  if (String(formData.get("terms_accepted") ?? "") !== "on") {
    return {
      error:
        "Please confirm you agree to the Terms of Service for your account type (and, for an audience account, that you're 18 or over).",
    };
  }

  const supabase = await createClient();
  const metadata = {
    full_name: fullName,
    role,
    terms_accepted_at: new Date().toISOString(),
    terms_version: currentTermsVersion(),
    ...(pendingEventReference ? { pending_event_reference: pendingEventReference } : {}),
  };

  // The usual path (16 Oct): the account is usable at once and our own
  // welcome email carries the confirm-your-email link (0074). Created through
  // the Admin API so Supabase neither holds the sign-in back nor sends its
  // own email; until the link is opened the dashboard is covered by the
  // verify overlay. Without the service-role key (a local checkout) we fall
  // through to Supabase's confirmation flow below.
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { data: allowed } = await supabase.rpc("signup_gate", { p_ip_hash: await callerIpHash() });
    if (allowed === false) {
      return { error: "Too many sign-ups from this connection. Please try again in an hour." };
    }

    const admin = createAdminClient();
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { ...metadata, verify_by_link: true },
    });
    if (createError || !created.user) {
      const code = (createError as { code?: string } | null)?.code;
      if (code === "email_exists" || /already.*registered/i.test(createError?.message ?? "")) {
        return { error: "An account with this email already exists. Sign in instead, or reset your password." };
      }
      if (code === "weak_password") return { error: createError?.message ?? "Please choose a stronger password." };
      return { error: createError?.message ?? "Something went wrong creating your account. Please try again." };
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      return { error: "Your account was created, but we couldn't sign you in. Please sign in." };
    }

    await sendVerificationEmail(supabase, created.user.id, ROLE_LABELS[role], returnToSurvey);
    await notify({
      eventKey: "account.welcome",
      recipientProfileId: created.user.id,
      link: "/onboarding",
      variables: { user_name: fullName, role_label: ROLE_LABELS[role], user_email: email },
    });
    await notifyAdmins({
      eventKey: "admin.new_signup",
      link: "/dashboard/admin/users",
      variables: { user_name: fullName, role_label: ROLE_LABELS[role], user_email: email },
    });

    revalidatePath("/", "layout");
    redirect(returnToSurvey ?? "/onboarding");
  }

  // Below is Supabase's own sign-up, which sends Supabase's unbranded
  // confirmation email. It exists only for a local checkout without the
  // service key; on a deployment (production or preview) all account email
  // must go through our outbox and Resend, so refuse rather than fall back.
  if (process.env.VERCEL) {
    console.error("[sign-up] SUPABASE_SERVICE_ROLE_KEY is not set on this deployment — refusing Supabase's own email");
    return { error: "Sign-up is temporarily unavailable. Please try again shortly." };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(returnToSurvey ?? "/onboarding")}`,
      // The profile row is created by the `handle_new_user` trigger, not here,
      // so the terms acceptance travels with the sign-up metadata — there's no
      // session to write with yet when email confirmation is on (0021).
      data: metadata,
    },
  });

  if (error) {
    // Supabase's own mailer caps confirmation emails per hour across the
    // whole project until custom SMTP is set up (docs/email-setup.md).
    if (error.code === "over_email_send_rate_limit") {
      return {
        error:
          "We couldn't send your confirmation email just now — too many sign-ups in the last hour. Please try again in a little while.",
      };
    }
    return { error: error.message };
  }

  if (data.user) {
    await notify({
      eventKey: "account.welcome",
      recipientProfileId: data.user.id,
      link: "/onboarding",
      variables: { user_name: fullName, role_label: ROLE_LABELS[role], user_email: email },
    });
    await notifyAdmins({
      eventKey: "admin.new_signup",
      link: "/dashboard/admin/users",
      variables: { user_name: fullName, role_label: ROLE_LABELS[role], user_email: email },
    });
  }

  // Email confirmation is on, so there is no session yet: the link in the
  // email signs them in and lands them on onboarding (/auth/callback). Show a
  // proper "check your inbox" screen with the address and a resend button —
  // a one-line note under the form was easy to miss (client, 13 Oct).
  if (!data.session) {
    redirect(`/auth/check-email?email=${encodeURIComponent(email)}`);
  }

  revalidatePath("/", "layout");
  redirect("/onboarding");
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  let redirectTo = safeRedirectPath(String(formData.get("redirectTo") ?? ""), "/dashboard");

  if (!email || !password) {
    return { error: "Please enter your email and password." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Blocked/suspended accounts are also banned in Supabase Auth (syncAuthBan):
    // say "on hold", with the date for a suspension, not Supabase's wording.
    if (error.code === "user_banned") {
      const hold = await accountHoldByEmail(email);
      return { error: holdMessage(hold.onHold ? hold.until : null) };
    }
    if (error.code === "email_not_confirmed") {
      return {
        error:
          "Please confirm your email address first — open the link we emailed you when you signed up. Can't find it? Send a new one below.",
        unconfirmedEmail: email,
      };
    }
    return { error: error.message };
  }

  // Blocked accounts must not get a usable session at all. The credentials
  // were valid, so tear the session back down immediately.
  if (data.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_active, suspended_until, role, email_verified_at")
      .eq("id", data.user.id)
      .maybeSingle<{ is_active: boolean; suspended_until: string | null; role: Role; email_verified_at: string | null }>();

    // An automatic no-show suspension that has run its course lifts here too
    // — otherwise someone whose year was up could never sign back in, since
    // the middleware's lift only runs for a session that already exists.
    let active = profile?.is_active !== false;
    if (!active && profile?.suspended_until && new Date(profile.suspended_until) <= new Date()) {
      const { data: lifted } = await supabase.rpc("lift_expired_suspension");
      active = lifted === true;
    }

    if (profile && !active) {
      await supabase.auth.signOut();
      const hold = holdFromProfile(profile);
      return { error: holdMessage(hold.onHold ? hold.until : null) };
    }

    // Not confirmed yet and no live link out there (an account from before
    // 0074, or the link expired): send the welcome email now.
    if (profile && profile.role !== "admin" && profile.email_verified_at === null) {
      const { data: pending } = await supabase.rpc("email_verification_pending");
      if (pending === false) {
        await sendVerificationEmail(
          supabase,
          data.user.id,
          ROLE_LABELS[profile.role],
          // Someone signing in from a survey comes back to it after confirming.
          redirectTo.startsWith("/survey/") ? redirectTo : null,
        );
      }
    }

    // Admins have no /dashboard home of their own — land them on the admin
    // overview directly unless they were heading somewhere specific (QA
    // 30 Oct #14). dashboard/page.tsx still redirects as a safety net.
    if (profile?.role === "admin" && redirectTo === "/dashboard") redirectTo = "/dashboard/admin";
  }

  revalidatePath("/", "layout");
  redirect(redirectTo);
}

/**
 * "Send a new confirmation link" for someone whose sign-up was never
 * confirmed (an account from before our own confirmation step). Sends OUR
 * branded sign-in link — opening it proves the inbox is theirs, signs them in
 * and carries on to profile set-up — never Supabase's unbranded email. Always
 * answers the same way so it can't be used to discover which addresses have
 * accounts; ours is limited to one a minute per account.
 */
export async function resendConfirmation(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Please enter your email address." };

  if ((await sendSignInLinkEmail(email.toLowerCase(), "/onboarding")) === "unavailable") {
    return { error: "We couldn't send the link just now. Please try again in a few minutes." };
  }
  return {
    message: `If ${email} has an account waiting to be confirmed, a new link is on its way. Check your spam folder too.`,
  };
}

/**
 * "Send it again" on the verify overlay / banner, for a signed-in account
 * whose email isn't proved yet. Sends our own welcome email with a fresh
 * one-time link (0074) — the previous link stops working.
 */
export async function resendVerification(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  // A survey's "confirm your email" step sends its own path so the new link
  // brings the respondent back to the survey, signed in.
  const returnTo = safeRedirectPath(String(formData.get("next") ?? ""), "");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Please sign in again." };

  const { data: allowed } = await supabase.rpc("rate_limit_hit", {
    p_action: "email_verification",
    p_window_seconds: 600,
    p_max: 3,
  });
  if (allowed === false) {
    return { error: "We've sent a few already — please check your inbox (and spam) and try again in 10 minutes." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email_verified_at")
    .eq("id", user.id)
    .maybeSingle<{ role: Role; email_verified_at: string | null }>();
  if (profile?.email_verified_at) {
    return { message: "Your email is already confirmed — refresh the page." };
  }
  const sent = await sendVerificationEmail(
    supabase,
    user.id,
    ROLE_LABELS[profile?.role ?? "audience"],
    returnTo.startsWith("/survey/") ? returnTo : null,
  );
  if (!sent) {
    return { error: "We couldn't send the email just now. Please try again in a few minutes." };
  }
  return { message: `Sent — check ${user.email} (and your spam folder). The new link replaces the old one.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) {
    return { error: "Please enter your email address." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "That email address doesn't look right." };
  }

  // Our own branded email (works on any device, no Supabase redirect settings
  // involved). Never Supabase's unbranded one: if ours can't go out we say so.
  // On hold (blocked, or suspended until a date): no reset link — tell them
  // why instead (client, 1 Dec). This does reveal that the address has an
  // account on hold; the client chose that over the generic answer.
  const hold = await accountHoldByEmail(email.toLowerCase());
  if (hold.onHold) return { error: holdMessage(hold.until) };

  // From a survey's "Forgot password?": the link returns them to that survey.
  const returnTo = String(formData.get("next") ?? "").trim() || null;
  if ((await sendPasswordResetEmail(email.toLowerCase(), returnTo)) === "unavailable") {
    return { error: "We couldn't send the reset email just now. Please try again in a few minutes." };
  }

  // Don't reveal whether the email exists.
  return {
    message:
      "If an account exists for that email, we've sent a link to reset your password.",
  };
}

export async function updatePassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const passwordError = passwordProblem(password);
  if (passwordError) return { error: passwordError };
  if (password !== confirm) {
    return { error: "Those passwords don't match." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The reset link signs the user in via the callback; without a session the
  // link has expired or was already used.
  if (!user) {
    return {
      error:
        "Your reset link has expired or already been used. Please request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  // A reset started from a survey goes back to it; otherwise the dashboard.
  const next = String(formData.get("next") ?? "");
  redirect(SURVEY_RETURN_RE.test(next) ? next : "/dashboard");
}

/**
 * "Continue with Google" — sign-in, sign-up and the survey's account step all
 * post here. Hands the browser to Google; Google (via Supabase) returns to
 * /auth/callback?provider=google, which secures the account and, for a new
 * one, sends it on to /auth/complete.
 *
 * `role` is the sign-up card the person picked (or "audience", locked, from a
 * survey) and only travels as a hint for /auth/complete — the role is written
 * there, after Terms are accepted, never from this URL alone.
 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeRedirectPath(String(formData.get("next") ?? ""), "/onboarding");
  if (!googleSignInEnabled()) {
    redirect(`/auth/sign-in?error=google&redirectTo=${encodeURIComponent(next)}`);
  }

  const params = new URLSearchParams({ provider: "google", next });
  const role = signupRoleOrNull(String(formData.get("role") ?? ""));
  if (role) params.set("role", role);
  if (formData.get("locked") === "1") params.set("locked", "1");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await siteUrl()}/auth/callback?${params.toString()}`,
      // Always show the account chooser — a shared computer shouldn't silently
      // continue as whoever Google last signed in.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    redirect(`/auth/sign-in?error=google&redirectTo=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}
