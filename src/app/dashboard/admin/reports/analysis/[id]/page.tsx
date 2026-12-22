import Link from "next/link";
import { AutoRefresh } from "./AutoRefresh";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { ReportArticle } from "@/components/reports/ReportArticle";
import { deleteAnalysisReport, retryAnalysisReport, shareAnalysisReport } from "../actions";
import { formatDateTime } from "@/lib/format";
import { loadReport, reportSubtitle } from "./report-data";
import { PrintButton } from "./PrintButton";
import { CLOSE_REASON_LABELS } from "@/lib/analysis/campaign-report";

export const metadata = { title: "Analysis report · Admin" };

// "Retry now" runs the report worker after the response (kickSurveyReports).
export const maxDuration = 300;

const RETRY_MESSAGES: Record<string, string> = {
  queued: "Trying again now — it usually takes a few minutes, and you'll get a notification when it's ready. If the AI service is still unavailable, we'll keep trying.",
  running: "It's already being generated.",
  complete: "This report already has its analysis.",
  published: "Unpublish this report first, so the brand doesn't see the new analysis before you've read it.",
  too_few: "Reports need at least 5 passed responses for a generated analysis.",
};

/**
 * One playground report (14 Oct standup): the write-up with its charts on the
 * page, every figure in an appendix, and PDF / Word downloads. Charts are drawn
 * from figures computed in code (src/lib/analysis/figures.ts); the AI only
 * chose which to show.
 */
export default async function AnalysisReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ shared?: string; share_error?: string; retry?: string }>;
}) {
  await requireRole(["admin"]);
  const { id } = await params;
  const { shared, share_error: shareError, retry } = await searchParams;
  const supabase = await createClient();
  const report = await loadReport(supabase, id);
  if (!report) notFound();

  // Written in the background (0132). If it's been "writing" for over ten
  // minutes the background step died: say so; the figures are still below.
  const writing = report.status === "generating";
  const stalled = writing && Date.now() - new Date(report.generating_since ?? report.created_at).getTime() > 10 * 60_000;


  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard/admin/reports/analysis" className="text-sm text-[var(--color-brand)]">
          ← Analysis playground
        </Link>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <a href={`/dashboard/admin/reports/analysis/${report.id}/docx`} className="btn btn-ghost text-sm">
            Download Word (.docx)
          </a>
        </div>
      </div>

      {report.source === "auto" && (
        <div className="no-print card p-5 text-sm" data-testid="auto-report-info">
          <p className="font-semibold">
            {report.shared_with_brand_at ? "Automatic report — published" : "Automatic report — draft, needs review"}
          </p>
          <p className="mt-1 text-[var(--color-ink-soft)]">
            Generated when the survey closed
            {report.figures.report ? ` (${CLOSE_REASON_LABELS[report.figures.report.cover.close_reason] ?? report.figures.report.cover.close_reason})` : ""}
            {report.report_version && report.report_version > 1 ? `, version ${report.report_version}` : ""}, from the anonymised
            responses (passed only) and the campaign, brand and event details. Every number is counted in code; the AI
            generated the words around them. Check it reads right before publishing it to the brand.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`/dashboard/admin/reports/analysis/${report.id}/inputs?file=csv`} className="btn btn-ghost text-sm">
              Input: responses.csv
            </a>
            <a href={`/dashboard/admin/reports/analysis/${report.id}/inputs?file=json`} className="btn btn-ghost text-sm">
              Input: context.json
            </a>
            {report.survey_template_id && (
              <Link href={`/dashboard/admin/surveys/${report.survey_template_id}/results#auto-report`} className="btn btn-ghost text-sm">
                Survey results
              </Link>
            )}
          </div>
        </div>
      )}

      {writing && !stalled && (
        <div className="no-print rounded-xl bg-[var(--color-gold)]/40 px-4 py-3 text-sm" role="status">
          <AutoRefresh />
          <p className="font-semibold">Generating the report…</p>
          <p className="mt-0.5">
            The figures are saved and shown below. The generated analysis usually takes a minute or two — this page
            fills in by itself, and every admin gets a notification and an email with a link when it&apos;s ready.
          </p>
        </div>
      )}
      {stalled && (
        <p className="no-print rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]" role="alert">
          The analysis didn&apos;t finish generating. The figures below are saved, and it will be tried again
          automatically.
        </p>
      )}

      {report.error && (
        <p className="no-print rounded-xl bg-[var(--color-gold)]/40 px-4 py-3 text-sm">{report.error}</p>
      )}
      {retry && (
        <p className="no-print rounded-xl bg-[var(--color-gold)]/40 px-4 py-3 text-sm" role="status">
          {RETRY_MESSAGES[retry] ?? "The retry couldn't be started. Please try again."}
        </p>
      )}
      {(report.status === "figures_only" || stalled) && !report.shared_with_brand_at && (
        <form action={retryAnalysisReport} className="no-print flex flex-wrap items-center gap-3">
          <input type="hidden" name="report_id" value={report.id} />
          <button type="submit" className="btn btn-ghost text-sm">Retry now</button>
          <Link href="/dashboard/admin/reports/analysis#failures" className="text-sm underline">
            Failures and retries
          </Link>
        </form>
      )}

      <ReportArticle
        report={report}
        subtitle={reportSubtitle(report)}
        footer={
          <>
            {report.source_filename ? `From ${report.source_filename}. ` : ""}
            {report.dropped_columns.length > 0
              ? `Removed as personal before analysis: ${report.dropped_columns.join(", ")}. `
              : ""}
            {report.model ? `Generated with ${report.model} from the figures above; every number is computed from the file.` : ""}
          </>
        }
      />

      {/* Publish to the brand (0115): only a reviewed report reaches a brand. */}
      <div className="no-print card p-5">
        <h2 className="font-semibold">Share with the brand</h2>
        {shareError && (
          <p role="alert" className="mt-2 rounded-lg bg-[var(--color-pink)] px-3 py-2 text-sm text-[var(--color-accent)]">
            {shareError}
          </p>
        )}
        {shared === "1" && !shareError && (
          <p className="mt-2 rounded-lg bg-[var(--color-sage)] px-3 py-2 text-sm text-[var(--color-olive-deep)]">
            Published — the brand has been told and can read and download it from their campaign.
          </p>
        )}
        {report.shared_with_brand_at ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>
              Published to {report.campaigns?.brands?.brand_name ?? "the brand"} on{" "}
              {formatDateTime(report.shared_with_brand_at)}. They see the generated report and charts — not your instructions
              or the file name.
            </p>
            <form action={shareAnalysisReport}>
              <input type="hidden" name="id" value={report.id} />
              <input type="hidden" name="share" value="0" />
              <button type="submit" className="btn btn-ghost text-sm">Unpublish</button>
            </form>
          </div>
        ) : writing && !stalled ? (
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
            You can publish it once the generated analysis is ready.
          </p>
        ) : !report.campaigns ? (
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
            This report isn&apos;t linked to a campaign, so there&apos;s no brand to share it with.
          </p>
        ) : report.row_count < 5 ? (
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
            Brands only see results from 5 responses up — this report has {report.row_count}.
          </p>
        ) : (
          <form action={shareAnalysisReport} className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <input type="hidden" name="id" value={report.id} />
            <input type="hidden" name="share" value="1" />
            <p className="text-sm text-[var(--color-ink-soft)]">
              Read it through first. Publishing shows the generated report, charts and quotes to{" "}
              {report.campaigns.brands?.brand_name ?? "the brand"} on their campaign, with a Word download, and emails them.
            </p>
            <ConfirmSubmitButton
              label="Publish to brand…"
              className="btn btn-primary text-sm"
              title={`Publish “${report.title}” to ${report.campaigns.brands?.brand_name ?? "the brand"}?`}
              points={[
                "The brand sees the generated report, charts and the anonymous quotes in it — never your instructions, the file name or who answered.",
                "They're emailed and can download it as a Word document.",
                "You can unpublish it later.",
              ]}
              confirmLabel="Publish"
              pendingLabel="Publishing…"
            />
          </form>
        )}
      </div>

      <form action={deleteAnalysisReport} className="no-print">
        <input type="hidden" name="id" value={report.id} />
        <ConfirmSubmitButton
          label="Delete report…"
          className="btn btn-ghost text-sm"
          title="Delete this report?"
          points={["Remove the report and its figures. The original survey responses aren't affected."]}
          confirmLabel="Yes, delete"
          danger
        />
      </form>
    </div>
  );
}
