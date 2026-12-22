import Link from "next/link";
import { surveyIntroBrand } from "@/lib/survey-brand";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { publicOrigin } from "@/lib/public-origin";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/ui";
import type { SurveyQuestion, SurveyTemplate } from "@/lib/types";
import { PreviewSurveyForm } from "./PreviewSurveyForm";
import { CopyLinkButton } from "./CopyLinkButton";

export const metadata = { title: "Survey preview · Admin" };

export default async function SurveyPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: template }, { data: questionRows }] = await Promise.all([
    supabase.from("survey_templates").select("*").eq("id", id).maybeSingle(),
    supabase.from("survey_questions").select("*").eq("template_id", id).order("order_index"),
  ]);
  if (!template) notFound();

  const tpl = template as SurveyTemplate;
  // Welcome / thank-you picture: the survey's footer logo, else the campaign brand (0136).
  const introBrand = await surveyIntroBrand(supabase, tpl.id, {
    logoUrl: tpl.footer_logo_url,
    brandName: tpl.footer_brand_name,
  });
  const allQuestions = (questionRows ?? []) as SurveyQuestion[];
  const hiddenCount = allQuestions.filter((q) => q.type === "hidden_field").length;

  // Mirrors the survey_form_questions view (0033): no hidden_field rows, and
  // an attention check's expected_answer never reaches anything a respondent
  // (or someone previewing as one) can read.
  const questions = allQuestions
    .filter((q) => q.type !== "hidden_field")
    .map((q) => {
      if (q.type !== "attention_check" || !q.config.expected_answer) return q;
      const { expected_answer: _expected_answer, ...rest } = q.config;
      return { ...q, config: rest };
    });

  // The shareable link (0143): opens this survey as a participant sees it — draft
  // or published, no sign-in, nothing saved, no way into the admin portal. Null
  // only if the migration isn't applied yet.
  const { data: previewToken } = await supabase.rpc("survey_preview_token", { p_template_id: id });
  const previewUrl = previewToken ? `${publicOrigin()}/survey-preview/${previewToken}` : null;

  return (
    <div>
      <PageHeader
        title={`Preview · ${tpl.title}`}
        subtitle={`${tpl.kind === "pre_event" ? "Pre-event" : "Post-event"} survey — answers here are never saved`}
      />
      <Link
        href={`/dashboard/admin/surveys/${id}`}
        className="mb-4 inline-block text-sm text-[var(--color-brand)]"
      >
        ← Back to editor
      </Link>

      <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-sm">
          <p className="font-medium text-[var(--color-ink)]">Shareable preview link</p>
          <p className="text-[var(--color-ink-soft)]">
            Anyone with this link can open the survey as a participant sees it — even before it is published, with
            no sign-in. Nothing they answer is saved, and it gives no access to the admin portal.
          </p>
        </div>
        {previewUrl ? <CopyLinkButton url={previewUrl} /> : <p className="text-sm text-[var(--color-ink-soft)]">Link unavailable (apply migration 0143).</p>}
      </div>

      {tpl.status === "published" && tpl.is_public && tpl.kind === "pre_event" && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-sm">
            <p className="font-medium text-[var(--color-ink)]">Live survey link</p>
            <p className="text-[var(--color-ink-soft)]">The survey is published — this is the real link participants use.</p>
          </div>
          <CopyLinkButton url={`${publicOrigin()}/survey/${tpl.id}`} />
        </div>
      )}

      {hiddenCount > 0 && (
        <p className="mb-6 text-sm text-[var(--color-ink-soft)]">
          This survey also collects {hiddenCount} hidden field{hiddenCount === 1 ? "" : "s"} automatically
          from the respondent's profile — never shown on the form itself, so it isn't shown here either.
        </p>
      )}

      {questions.length === 0 ? (
        <div className="card p-8 text-center text-[var(--color-ink-soft)]">
          Add at least one question in the editor to preview it.
        </div>
      ) : (
        // Full screen, like a respondent sees it on a laptop — the dashboard's
        // content column was too narrow to judge the layout (GitHub #10).
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[var(--color-mist)]">
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-black/5 bg-[var(--color-mist)]/90 px-6 py-3 backdrop-blur">
            <p className="text-sm font-semibold">
              <strong className="font-bold uppercase tracking-wide text-[var(--color-brand)]">This is a preview link</strong>
              {" · "}
              {tpl.title}{" "}
              <span className="font-normal text-[var(--color-ink-soft)]">— answers here are never saved</span>
            </p>
            <div className="flex items-center gap-2">
              {previewUrl && <CopyLinkButton url={previewUrl} />}
              <Link href={`/dashboard/admin/surveys/${id}`} className="btn btn-ghost text-sm">
                ← Back to editor
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-5xl px-4 py-10">
            <PreviewSurveyForm questions={questions} template={tpl} introLogoUrl={introBrand.logoUrl} introLogoName={introBrand.name} />
          </div>
        </div>
      )}
    </div>
  );
}
