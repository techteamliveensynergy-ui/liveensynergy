import type { AnalysisFigures, ColumnFigures } from "./figures";
import type { AnalysisNarrative } from "./narrative";
import { demographicColumns, hideSmallGroups } from "./breakdowns";

/**
 * The ONE survey report format (client, 23 Nov): the Campaign Performance
 * Report from the package brief — Measurement + Insights. Generated
 * automatically when a survey closes (0127, src/lib/survey-reports/).
 *
 * Everything in this file is computed in code and stored on the report's
 * figures (`figures.report`); the AI only writes the words around it, in the
 * fixed sections below. Shared by server and client code.
 */

export const REPORT_FORMAT = "campaign_performance_v1";

/** The fixed section order. A section the survey didn't measure says so. */
export const REPORT_SECTIONS = {
  audience: "Audience profile",
  brand_impact: "Brand impact",
  experience: "Event experience and attitudes",
  open_responses: "Open-ended responses",
  key_findings: "Key findings",
} as const;

export const NOT_MEASURED = "Not measured in this survey.";

export interface ReportMeasurement {
  registered: number | null;
  checked_in: number | null;
  attendance_rate_pct: number | null;
  surveys_completed: number;
  completion_rate_pct: number | null;
  codes_issued: number | null;
  codes_redeemed: number | null;
  redemption_rate_pct: number | null;
  participant_target: number | null;
  target_reached_pct: number | null;
  package_value_gbp: number | null;
}

export interface ComparisonItem {
  question: string;
  kind: "choice" | "multi" | "number";
  pre_answered: number;
  post_answered: number;
  /** choice / multi: one row per answer, % of those who answered. */
  rows?: { label: string; pre_pct: number; post_pct: number; change_pp: number }[];
  /** number / rating */
  pre_mean?: number;
  post_mean?: number;
  /** number: standard deviations, for the significance test (absent on reports before Dec 2026). */
  pre_sd?: number;
  post_sd?: number;
}

export interface ReportComparison {
  pre_title: string;
  pre_responses: number;
  post_responses: number;
  items: ComparisonItem[];
  /** Questions asked in only one of the two surveys (listed, never forced into a comparison). */
  unmatched_pre: string[];
  unmatched_post: string[];
}

export interface ReportCover {
  brand: string | null;
  campaign: string | null;
  campaign_reference: string | null;
  event: string | null;
  event_date: string | null;
  venue: string | null;
  survey_title: string;
  survey_kind: "pre_event" | "post_event";
  first_response: string | null;
  last_response: string | null;
  closed_at: string;
  close_reason: string;
}

export interface CampaignReportMeta {
  format: typeof REPORT_FORMAT;
  cover: ReportCover;
  measurement: ReportMeasurement;
  comparison: ReportComparison | null;
  /** Figure column ids that are demographics (age band, gender, country, income band). */
  demographic_columns: string[];
  /** Data notes worked out in code (held/rejected responses left out, etc.). */
  notes: string[];
  /** Net scores, group differences and the response timeline (absent on reports before Dec 2026). */
  advanced?: import("./advanced").AdvancedAnalysis;
}

export const CLOSE_REASON_LABELS: Record<string, string> = {
  event_passed: "the event day ended",
  campaign_completed: "the campaign was completed",
  campaign_closed: "the campaign was closed",
  archived: "the survey was archived",
  event_cancelled: "the event was cancelled",
  manual: "an admin asked for a report",
};

/** Smallest group a brand may see a number for. Matches the brand rules (0060, 0115). */
export const MIN_GROUP = 5;

/**
 * The brand's copy: any demographic group under 5 people shows "<5" (no
 * count, no percentage) — otherwise "the one 55–64 woman in Leeds" is
 * identifiable without a name. Admins see exact numbers.
 */
export function suppressSmallGroups(figures: AnalysisFigures): AnalysisFigures {
  // Hand-made reports have no stored list, and a survey can ask age or gender
  // in its own words as well as in the preset column: find them by name too.
  const demo = new Set([
    ...(figures.report?.demographic_columns ?? []),
    ...(figures.demographic ?? []),
    ...demographicColumns(figures),
  ]);
  if (demo.size === 0) return figures;
  const mask = (c: ColumnFigures): ColumnFigures =>
    demo.has(c.id) && c.counts
      ? {
          ...c,
          counts: c.counts.map((r) => (r.count < MIN_GROUP ? { ...r, count: 0, pct: 0, masked: true } : r)),
        }
      : c;
  // Splits made for the team may hold groups of 2-4; the brand terms allow no
  // reporting group under 5, demographic or not. A group already hidden
  // there is one person (the playground's minimum is two).
  const breakdowns = figures.breakdowns
    ?.map((b) => ({ ...b, groups: hideSmallGroups(b.groups, (g) => (g.masked ? 1 : g.n)) }))
    .filter((b) => b.groups.filter((g) => !g.masked).length >= 2 && !(b.combined && b.groups.some((g) => g.masked)));
  const heatmaps = figures.heatmaps?.flatMap((h) => {
    const hidden = hideSmallGroups(h.groups.map((g) => ({ ...g, pcts: [] })));
    const keep = hidden.flatMap((g, i) => (g.masked ? [] : [i]));
    if (keep.length < 2) return [];
    return [{ ...h, groups: keep.map((i) => h.groups[i]), rows: h.rows.map((r) => ({ ...r, cells: keep.map((i) => r.cells[i]) })) }];
  });
  return {
    ...figures,
    columns: figures.columns.map(mask),
    ...(breakdowns ? { breakdowns } : {}),
    ...(heatmaps ? { heatmaps } : {}),
  };
}

export const pct = (part: number | null | undefined, whole: number | null | undefined): number | null =>
  part == null || !whole ? null : Math.round((part / whole) * 1000) / 10;

export const gbp = (n: number | null | undefined) =>
  n == null ? "—" : `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * The Measurement tiles, in the order the package brief lists them. No
 * redemption tile: codes are redeemed on third-party ticketing apps, so the
 * platform has no real redemption figure; and no verified-attendance tile
 * (client, 1 Dec — attendance stays out of reports).
 */
export function measurementTiles(m: ReportMeasurement): { label: string; value: string; hint?: string }[] {
  const num = (n: number | null) => (n == null ? "—" : n.toLocaleString("en-GB"));
  const rate = (n: number | null) => (n == null ? "" : `${n}%`);
  return [
    { label: "Participants registered", value: num(m.registered) },
    {
      label: "Completed surveys",
      value: num(m.surveys_completed),
      hint: m.participant_target ? `of ${m.participant_target.toLocaleString("en-GB")} in the package${m.target_reached_pct != null ? ` (${m.target_reached_pct}%)` : ""}` : undefined,
    },
    { label: "Survey completion rate", value: rate(m.completion_rate_pct) || "—", hint: "completed ÷ registered" },
    { label: "Discount codes issued", value: num(m.codes_issued) },
  ];
}

/**
 * Live operational figures the generated text must not restate (client,
 * 1 Dec): attendance / check-in, discount-code issue and redemption, and
 * "so far" / "at the time of reporting" hedges. They change after the report
 * is made (and read as failures on a pre-event survey, where nobody has
 * attended or redeemed yet); the Measurement section already shows them.
 * Cost per completed survey / participant is left out of reports altogether
 * (client, 29 Dec), so sentences quoting it go too.
 */
const OPERATIONAL_SENTENCE =
  /\bcost[- ]per[- ](completed|survey|participant|response|completion)|£[\d,.]+ per (completed survey|survey response|response)\b|\battendance\b|\bchecked[- ]in\b|\bcheck[- ]ins?\b|\bredee?m|\bredemption|\bcodes?\b[^.]*\bissued\b|\bissued\b[^.]*\bcodes?\b|\bso far\b|\b(at the )?time of (this )?(reporting|report|writing)\b|\bto date\b/i;

function dropOperational(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((para) => {
      const bullet = para.trimStart().startsWith("• ") ? "• " : "";
      const body = bullet ? para.trimStart().slice(2) : para;
      const kept = body
        .split(/(?<=[.!?])\s+(?=[A-Z0-9“"‘'(£•])/)
        .filter((sentence) => !OPERATIONAL_SENTENCE.test(sentence))
        .join(" ")
        .trim();
      return kept ? bullet + kept : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

/**
 * The generated text of a Campaign Performance Report with those sentences
 * removed. Applied when the report is saved AND when it is shown or
 * downloaded, so reports made before this rule read the same.
 */
export function tidyReportNarrative(n: AnalysisNarrative): AnalysisNarrative {
  return {
    ...n,
    summary: dropOperational(n.summary),
    sections: n.sections.map((s) => ({ ...s, body: dropOperational(s.body) || NOT_MEASURED })),
    caveats: n.caveats.filter((c) => !OPERATIONAL_SENTENCE.test(c)),
  };
}
