import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Account on hold" };

/**
 * Where a blocked or suspended account lands — signed out by the middleware
 * from whatever page it was on, or turned away at sign-in. A suspension
 * carries ?until=<iso> (middleware) so the page can say when access returns.
 */
export default async function BlockedPage({ searchParams }: { searchParams: Promise<{ until?: string }> }) {
  const { until: untilParam } = await searchParams;
  const untilMs = untilParam ? Date.parse(untilParam) : NaN;
  const until = Number.isFinite(untilMs) && untilMs > Date.now() ? new Date(untilMs).toISOString() : null;
  return (
    <div className="les-site les-dash les-print-light grid min-h-screen place-items-center bg-[var(--color-mist)] p-6">
      <div className="w-full max-w-md text-center">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="card p-8">
          <div className="text-4xl" aria-hidden>
            🔒
          </div>
          <h1 className="mt-3 font-display text-xl font-semibold text-[var(--color-ink)]">
            Your account is on hold
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
            {until ? (
              <>
                Your access to Live·En·Synergy is suspended until{" "}
                <span className="font-semibold text-[var(--color-ink)]">{formatDateTime(until)}</span> (UK time), so
                you&apos;ve been signed out. You&apos;ll be able to sign in again then.
              </>
            ) : (
              <>Your access to Live·En·Synergy is on hold, so you&apos;ve been signed out.</>
            )}{" "}
            If you think this is a mistake, get in touch and our team will take another look.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="btn btn-primary">
              Contact the team
            </Link>
            <Link href="/" className="btn btn-ghost">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
