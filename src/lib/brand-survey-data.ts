import type { SupabaseClient } from "@supabase/supabase-js";
import { questionNumbers } from "@/lib/surveys";
import { CSV_BOM, csvRow } from "@/lib/csv";
import {
  answerToText,
  CHOICE_TYPES,
  choiceBars,
  meanAndSd,
  QUESTION_TYPE_LABELS,
  questionTitle,
  rankingRows,
  scaleBars,
} from "@/lib/survey-results";
import type { SurveyQuestion } from "@/lib/types";
import { CLOSE_REASON_LABELS } from "@/lib/analysis/campaign-report";

/**
 * A brand's own survey data (0138): results per question, the anonymised
 * one-row-per-respondent CSV and the question summary — available once the
 * survey closes (same rule as the automatic report) or an admin shares it
 * early, and never below 5 passed responses. Every check is in the database
 * (brand_survey_data_status / brand_survey_export_rows); this file only
 * formats what those return.
 */

export interface BrandSurveyDataStatus {
  available: boolean;
  close_reason: string | null;
  shared_at: string | null;
  passed: number;
  min_responses: number;
  kind: "pre_event" | "post_event";
}

export async function brandSurveyDataStatus(supabase: SupabaseClient, templateId: string) {
  const { data } = await supabase.rpc("brand_survey_data_status", { p_template_id: templateId });
  return (data ?? null) as BrandSurveyDataStatus | null;
}

/** Why the data is (or isn't yet) available, in the brand's words. */
export function brandDataAvailability(s: BrandSurveyDataStatus): string {
  if (s.close_reason) return `Survey closed — ${CLOSE_REASON_LABELS[s.close_reason] ?? s.close_reason}.`;
  if (s.shared_at) return "Shared early by the Live En Synergy team.";
  return s.kind === "pre_event"
    ? "Available once the survey closes — the day after your event."
    : "Available once the survey closes — when the campaign is completed.";
}

type BrandQuestion = Pick<SurveyQuestion, "id" | "order_index" | "type" | "prompt" | "options" | "config">;

interface BrandExportRow {
  respondent_no: number;
  reference: string;
  submitted_on: string;
  duration_seconds: number;
  questions_answered: number;
  age_band: string | null;
  gender: string | null;
  country: string | null;
  income_band: string | null;
  answers: Record<string, unknown>;
}

const BATCH = 500;

/** The brand's one-row-per-respondent file: passed responses, nothing identifying. */
export async function brandResponsesCsv(supabase: SupabaseClient, templateId: string): Promise<string | null> {
  const { data: qData } = await supabase.rpc("brand_survey_questions", { p_template_id: templateId });
  if (!qData) return null;
  const questions = qData as BrandQuestion[];
  const numbers = questionNumbers(questions);
  let out =
    CSV_BOM +
    csvRow([
      "Response ID", "Submitted", "Time taken (seconds)", "Questions answered",
      "Age band", "Gender", "Country", "Income band",
      ...questions.map((q, i) => `Q${numbers[i]}. ${questionTitle(q) || QUESTION_TYPE_LABELS[q.type]}`),
    ]);
  let afterNo = 0;
  for (;;) {
    const { data, error } = await supabase.rpc("brand_survey_export_rows", {
      p_template_id: templateId,
      p_after_no: afterNo,
      p_limit: BATCH,
    });
    if (error) return null;
    const rows = (data ?? []) as BrandExportRow[];
    for (const r of rows) {
      out += csvRow([
        r.reference,
        r.submitted_on ? r.submitted_on.slice(0, 10).split("-").reverse().join("/") : "",
        r.duration_seconds,
        r.questions_answered,
        r.age_band ?? "",
        r.gender ?? "",
        r.country ?? "",
        r.income_band ?? "",
        ...questions.map((q) => answerToText(q, r.answers[q.id], r.answers[`${q.id}:other`])),
      ]);
    }
    if (rows.length < BATCH) return out;
    afterNo = rows[rows.length - 1].respondent_no;
  }
}

interface ResultQuestion extends BrandQuestion {
  answered_count: number;
  num_count: number;
  num_sum: number;
  num_sumsq: number;
  na_count: number;
  option_counts: Record<string, number>;
  rank_sums: Record<string, number>;
}

/** Counts and percentages per option — the same layout as the admin's summary file. */
export async function brandSummaryCsv(supabase: SupabaseClient, templateId: string): Promise<string | null> {
  const [{ data }, { data: qData }] = await Promise.all([
    supabase.rpc("brand_survey_results", { p_template_id: templateId }),
    supabase.rpc("brand_survey_questions", { p_template_id: templateId }),
  ]);
  const results = data as { locked?: boolean; questions: ResultQuestion[] } | null;
  if (!results || results.locked) return null;
  // Number questions as the responses file does (it also has the open-text
  // ones this summary leaves out), so "Q3" means the same in both files.
  const numberOf = new Map(questionNumbers((qData ?? []) as BrandQuestion[]).map((no, i) => [(qData as BrandQuestion[])[i].id, no]));
  let out = CSV_BOM + csvRow(["Question no", "Question", "Type", "Answered", "Option / measure", "Count", "% of answered", "Value"]);
  results.questions.forEach((q, i) => {
    const answered = q.answered_count ?? 0;
    const base = [`Q${numberOf.get(q.id) ?? i + 1}`, questionTitle(q), QUESTION_TYPE_LABELS[q.type], answered];
    if (CHOICE_TYPES.includes(q.type)) {
      for (const b of choiceBars(q, q.option_counts ?? {}, answered)) out += csvRow([...base, b.label, b.count, b.share.toFixed(1), ""]);
    } else if (q.type === "scale") {
      for (const b of scaleBars(q, q.option_counts ?? {}, q.num_count ?? 0)) out += csvRow([...base, b.label, b.count, b.share.toFixed(1), ""]);
      const m = meanAndSd(q.num_count, Number(q.num_sum), Number(q.num_sumsq));
      out += csvRow([...base, "Mean", q.num_count ?? 0, "", m ? m.mean.toFixed(2) : ""]);
      out += csvRow([...base, "Standard deviation", "", "", m ? m.sd.toFixed(2) : ""]);
      if (q.na_count) out += csvRow([...base, "Not applicable", q.na_count, answered ? ((q.na_count / answered) * 100).toFixed(1) : "", ""]);
    } else if (q.type === "number") {
      const m = meanAndSd(q.num_count, Number(q.num_sum), Number(q.num_sumsq));
      out += csvRow([...base, "Mean", q.num_count ?? 0, "", m ? m.mean.toFixed(2) : ""]);
      out += csvRow([...base, "Standard deviation", "", "", m ? m.sd.toFixed(2) : ""]);
    } else if (q.type === "ranking") {
      for (const r of rankingRows(q, q.option_counts ?? {}, q.rank_sums ?? {})) {
        out += csvRow([...base, `${r.label} — average position`, r.count, "", r.avg != null ? r.avg.toFixed(2) : ""]);
      }
    }
  });
  return out;
}
