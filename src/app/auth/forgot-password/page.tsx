import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { SURVEY_RETURN_RE } from "@/lib/password-reset";

export const metadata = { title: "Forgot your password?" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  // Opened from a survey's sign-in panel: after the reset, back to that survey.
  const { next } = await searchParams;
  const returnTo = next && SURVEY_RETURN_RE.test(next) ? next : null;
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to reset it."
      footer={
        <>
          Remembered it?{" "}
          <Link
            href="/auth/sign-in"
            className="font-semibold text-[var(--color-brand)]"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <ForgotPasswordForm returnTo={returnTo} />
    </AuthShell>
  );
}
