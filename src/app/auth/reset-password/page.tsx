import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { SURVEY_RETURN_RE } from "@/lib/password-reset";

export const metadata = { title: "Set a new password" };

/** Also the first stop for a survey sign-up once its email is confirmed
 *  (?welcome=1, /auth/verify-email) — it has never chosen a password. */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const welcome = sp.welcome === "1";
  // A reset started from a survey comes back here with ?next=/survey/<id>.
  const returnTo = sp.next && SURVEY_RETURN_RE.test(sp.next) ? sp.next : null;
  return (
    <AuthShell
      title={welcome ? "Email confirmed — choose a password" : "Set a new password"}
      subtitle={
        welcome
          ? "Thanks for confirming. Pick a password so you can sign in again next time."
          : "Choose a new password for your account."
      }
      footer={
        welcome ? (
          <>
            Rather do this later?{" "}
            <Link href="/dashboard" className="font-semibold text-[var(--color-brand)]">
              Go to your dashboard
            </Link>
          </>
        ) : (
          <>
            Changed your mind?{" "}
            <Link href="/auth/sign-in" className="font-semibold text-[var(--color-brand)]">
              Back to sign in
            </Link>
          </>
        )
      }
    >
      <ResetPasswordForm returnTo={returnTo} />
    </AuthShell>
  );
}
