import Link from "next/link";
import { notFound } from "next/navigation";
import { questionNumbers } from "@/lib/surveys";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, MetricTile, PageHeader } from "@/components/dashboard/ui";
import { formatDateTime } from "@/lib/format";
import { QuestionResultCard, type ResultQuestion, type ResultStats } from "@/components/surveys/QuestionResultCard";
import { brandDataAvailability, brandSurveyDataStatus } from "@/lib/brand-survey-data";

export const metadata = { title: "Survey results" };

interface BrandResults {
  title: string;
  kind: string;
  status: string;
  counted: number;
  min_responses: number;
  last_response_at: string | null;
  questions: (ResultQuestion & ResultStats & { order_index: number })[];
  /** 0138: no per-question results until the survey closes or an admin shares it. */
  locked?: boolean;
}

/**
 * The brand's view of its campaign survey results (Admin Portal brief, 9 Oct:
 * "survey responses, reports, analysis — only brands can see"). Everything
 * comes from brand_survey_results() (0060), which checks the caller owns the
 * campaign and returns totals only: no names, no individual answers, no open
 * text, nothing per question until enough responses are in to stay anonymous.
 *
 * 0138: everything here — results and the anonymised downloads — opens when
 * the survey closes (or an admin shares it early); until then it's locked.
 */
export default async function BrandSurveyResultsPage({ params }: { params: Promise<{ templateId: string }> }) {
  await requireRole(["brand", "admin"]);
  const { templateId } = await params;
  const supabase = await createClient();
  const [{ data }, { data: reachData }, { data: reportData }, access] = await Promise.all([
    supabase.rpc("brand_survey_results", { p_template_id: templateId }),
    // Per-question "shown to" counts when the survey branches (0073).
    supabase.rpc("survey_question_reach", { p_template_id: templateId }),
    // Written reports the team has published to this brand (0115).
    supabase.rpc("brand_analysis_reports", { p_campaign_id: null }),
    brandSurveyDataStatus(supabase, templateId),
  ]);
  const reportCount = ((reportData ?? []) as unknown[]).length;
  const reach = (reachData ?? null) as Record<string, number> | null;
  const results = data as BrandResults | null;
  if (!results) notFound();

  const enough = results.counted >= results.min_responses;
  const locked = results.locked ?? !access?.available;
  const canDownload = Boolean(access?.available && access.passed >= access.min_responses);
  const exportHref = (file: "responses" | "summary") => `/dashboard/survey-results/${templateId}/export?file=${file}`;

  return (
    <div>
      <Link href="/dashboard/sponsored" className="mb-4 inline-block text-sm text-[var(--color-brand)]">
        ← Back to partnered events
      </Link>
      <PageHeader
        title={results.title}
        subtitle={`${results.kind === "pre_event" ? "Pre-event" : "Post-event"} survey results · totals only, no names or individual answers`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricTile label="Responses" value={results.counted} hint={results.status === "archived" ? "Survey closed" : "Survey open — updates as responses arrive"} />
        <MetricTile
          label="Latest response"
          value={results.last_response_at ? formatDateTime(results.last_response_at) : "—"}
        />
        <MetricTile
          label="Questions shown"
          value={enough && !locked ? results.questions.length : "—"}
          hint={locked ? "Opens when the survey closes" : "Written answers are in the download and your generated report"}
        />
      </div>

      {!locked && access && (
        <section className="card mb-6 p-5" data-testid="brand-survey-downloads">
          <h2 className="font-semibold">Download your survey data</h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-ink-soft)]">
            {brandDataAvailability(access)} Anonymised: responses that passed our quality check, one row per person — no
            names, emails, phone numbers or dates of birth, and contact details typed into answers are removed.
          </p>
          {canDownload ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={exportHref("responses")} className="btn btn-primary text-sm">
                Responses (CSV, one row per person)
              </a>
              <a href={exportHref("summary")} className="btn btn-ghost text-sm">
                Question summary (CSV)
              </a>
            </div>
          ) : (
            <p className="mt-3 text-sm">
              Downloads open from {access.min_responses} responses that passed our quality check ({access.passed} so far),
              so nobody can be singled out.
            </p>
          )}
        </section>
      )}

      <p className="mb-6 rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm text-[var(--color-ink-soft)]">
        {reportCount > 0 ? (
          <>
            Our team has published {reportCount === 1 ? "a generated report" : `${reportCount} generated reports`} with the
            findings, charts and recommendations.{" "}
            <Link href="/dashboard/reports#written-reports" className="font-semibold text-[var(--color-brand)]">
              Read {reportCount === 1 ? "it" : "them"} →
            </Link>
          </>
        ) : (
          <>
            Open-text answers aren&apos;t shown here. Once enough responses are in, they&apos;re summarised in your
            survey report under{" "}
            <Link href="/dashboard/reports#written-reports" className="font-semibold text-[var(--color-brand)]">
              Reporting &amp; analysis
            </Link>{" "}
            — we&apos;ll email you.
          </>
        )}
      </p>

      {locked ? (
        <EmptyState
          icon="🔒"
          title="Results open when the survey closes"
          body={`${access ? brandDataAvailability(access) : "Available once the survey closes."} You'll get a notification as soon as the results and the anonymised download are ready.`}
        />
      ) : !enough ? (
        <EmptyState
          icon="🔒"
          title="Results unlock at a few more responses"
          body={`To keep every participant anonymous, question results appear once ${results.min_responses} responses are in. ${results.counted} so far.`}
        />
      ) : (
        <div className="space-y-4">
          {results.questions.map((q, i) => (
            <QuestionResultCard
              key={q.id}
              number={questionNumbers(results.questions)[i]}
              q={q}
              s={q}
              counted={results.counted}
              shown={reach ? (reach[q.id] ?? 0) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
