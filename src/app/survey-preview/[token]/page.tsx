import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/ui/Logo";
import type { SurveyQuestion, SurveyTemplate } from "@/lib/types";
import { PreviewSurveyForm } from "@/app/dashboard/admin/surveys/[id]/preview/PreviewSurveyForm";

export const metadata = {
  title: "Survey preview",
  robots: { index: false, follow: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A survey as a participant sees it, for the link on a Campaign Order Form
 * (testing notes 6 Dec). Works before the survey is published and needs no
 * sign-in — the team can pass the link to a brand or colleague. The token is
 * unguessable and read through survey_preview_by_token() (0143), which strips
 * hidden fields and attention-check answers. Nothing typed here is saved, and
 * there is no route from here into the admin portal.
 */
export default async function SurveyPreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!UUID.test(token)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("survey_preview_by_token", { p_token: token });
  const preview = data as { template: SurveyTemplate; questions: SurveyQuestion[] } | null;
  if (!preview?.template) notFound();
  const { template, questions } = preview;

  return (
    <div className="les-site les-dash les-print-light min-h-screen bg-[var(--color-mist)]">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-black/5 bg-[var(--color-mist)]/90 px-6 py-3 backdrop-blur">
        <Link href="/">
          <Logo />
        </Link>
        <p className="text-sm font-semibold">
          <strong className="font-bold uppercase tracking-wide text-[var(--color-brand)]">This is a preview link</strong>
          {" · "}
          {template.title}{" "}
          <span className="font-normal text-[var(--color-ink-soft)]">
            — {template.kind === "pre_event" ? "pre-event" : "post-event"} survey. Nothing you answer here is saved.
          </span>
        </p>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-10">
        {questions.length === 0 ? (
          <div className="card p-8 text-center text-[var(--color-ink-soft)]">This survey has no questions yet.</div>
        ) : (
          <PreviewSurveyForm questions={questions} template={template} />
        )}
      </main>
    </div>
  );
}
