import { parseCsv, type AnalysisFigures, type ColumnFigures } from "./figures";
import type { ComparisonItem } from "./campaign-report";

/**
 * Advanced analysis for the Campaign Performance Report (client, 1 Dec):
 * net scores for rating questions, differences between demographic groups,
 * when people responded, and whether a before/after change is bigger than
 * chance. Everything is computed here, in code, from the same anonymised
 * passed-only responses.csv the rest of the report uses. The AI is handed
 * the results and may quote them, but never computes one itself.
 *
 * Pure and shared by server and client code. Stored on
 * `figures.report.advanced` when a report is generated; the significance and
 * margin-of-error helpers run at render time, so reports generated before
 * this existed get them too.
 */

/** Smallest group shown in a cross-tab, for admins and brands alike (0060, 0115). */
export const CROSSTAB_MIN_GROUP = 5;
const MAX_CROSSTABS = 6;
const MAX_TIMELINE_DAYS = 120;

export interface NetScore {
  column: string;
  question: string;
  /** nps: a 0–10 "would you recommend" question; rating: any other scale. */
  kind: "nps" | "rating";
  scale_max: number;
  answered: number;
  low_pct: number;
  mid_pct: number;
  high_pct: number;
  /** high % minus low %, -100…100. For NPS this is the Net Promoter Score. */
  net: number;
  bands: { low: string; mid: string; high: string };
}

export interface CrossTabGroup {
  label: string;
  /** 0 when masked — the stored figures never hold a small group's size. */
  n: number;
  /** Under CROSSTAB_MIN_GROUP people: no value shown, so nobody can be singled out. */
  masked?: boolean;
  value: number | null;
}

export interface CrossTab {
  column: string;
  question: string;
  /** The demographic question the respondents are split by ("Gender"). */
  by: string;
  /** mean: average rating; pct: % who gave `answer`. */
  measure: "mean" | "pct";
  answer?: string;
  scale_max?: number;
  /** Across the shown groups only (never including a hidden one). */
  overall: number;
  groups: CrossTabGroup[];
}

export interface ResponseDay {
  /** UK calendar date, YYYY-MM-DD. */
  date: string;
  count: number;
}

export interface AdvancedAnalysis {
  version: 1;
  timeline: ResponseDay[];
  scores: NetScore[];
  crosstabs: CrossTab[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const strip = (q: string) => q.replace(/^Q\d+[a-z]*\d*\.\s*/i, "");

/** Number questions that count things rather than rate them. */
const NOT_A_RATING = /how many|number of|\btimes\b|\bage\b|£|\bcost|spend|price|budget|year|minutes|hours|distance|miles/i;

/**
 * Is this column a rating scale (whole numbers, 0–10)? Returns the top of the
 * scale (5, 7 or 10), or null for counts, amounts and free numbers.
 */
export function ratingScale(c: ColumnFigures): number | null {
  if (c.kind !== "number" || !c.counts || c.counts.length < 2) return null;
  // The survey's own scale beats a guess from the answers given.
  if (c.scale_max != null) return c.scale_max <= 10 ? c.scale_max : null;
  if (NOT_A_RATING.test(c.name) && !IS_A_RATING.test(c.name)) return null;
  const values = c.counts.map((r) => Number(r.label));
  if (!values.every((v) => Number.isInteger(v) && v >= 0 && v <= 10)) return null;
  const max = Math.max(...values);
  // "How likely to recommend" is asked 0-10, even if nobody went above 7.
  if (/recommend/i.test(c.name) && max > 5) return 10;
  return max <= 5 ? 5 : max <= 7 ? 7 : 10;
}

/** Wording that makes it a rating even when it mentions a price or a year. */
const IS_A_RATING = /\brate\b|\brating\b|how (likely|satisfied|appealing|important)|recommend/i;

/** Low / middle / high bands of a scale. */
function bandsFor(scaleMax: number, nps: boolean) {
  if (nps) return { low: (v: number) => v <= 6, high: (v: number) => v >= 9, labels: { low: "0–6 detractors", mid: "7–8 passives", high: "9–10 promoters" } };
  if (scaleMax === 5) return { low: (v: number) => v <= 2, high: (v: number) => v >= 4, labels: { low: "1–2", mid: "3", high: "4–5" } };
  if (scaleMax < 5 || scaleMax === 6 || scaleMax === 8 || scaleMax === 9) {
    const low = Math.floor(scaleMax * 0.4);
    const high = Math.ceil(scaleMax * 0.7);
    return { low: (v: number) => v <= low, high: (v: number) => v >= high, labels: { low: `up to ${low}`, mid: "middle", high: `${high}–${scaleMax}` } };
  }
  if (scaleMax === 7) return { low: (v: number) => v <= 3, high: (v: number) => v >= 5, labels: { low: "1–3", mid: "4", high: "5–7" } };
  return { low: (v: number) => v <= 4, high: (v: number) => v >= 7, labels: { low: "0–4", mid: "5–6", high: "7–10" } };
}

export function netScore(c: ColumnFigures): NetScore | null {
  const scaleMax = ratingScale(c);
  if (scaleMax == null || !c.counts || c.answered === 0) return null;
  const nps = scaleMax === 10 && /recommend/i.test(c.name);
  const b = bandsFor(scaleMax, nps);
  let low = 0;
  let high = 0;
  for (const r of c.counts) {
    const v = Number(r.label);
    if (b.low(v)) low += r.count;
    else if (b.high(v)) high += r.count;
  }
  const lowPct = round1((low / c.answered) * 100);
  const highPct = round1((high / c.answered) * 100);
  return {
    column: c.id,
    question: strip(c.name),
    kind: nps ? "nps" : "rating",
    scale_max: scaleMax,
    answered: c.answered,
    low_pct: lowPct,
    mid_pct: round1(Math.max(0, 100 - lowPct - highPct)),
    high_pct: highPct,
    net: Math.round(highPct - lowPct),
    bands: b.labels,
  };
}

/** Responses per UK day, gaps filled with 0 (none when the span is very long). */
export function responseTimeline(submittedAt: string[]): ResponseDay[] {
  const ukDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" });
  const counts = new Map<string, number>();
  for (const t of submittedAt) {
    const d = new Date(t);
    if (Number.isNaN(d.getTime())) continue;
    const key = ukDay.format(d);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const days = [...counts.keys()].sort();
  if (days.length === 0) return [];
  const first = new Date(`${days[0]}T12:00:00Z`);
  const last = new Date(`${days[days.length - 1]}T12:00:00Z`);
  const span = Math.round((last.getTime() - first.getTime()) / 86_400_000) + 1;
  if (span > MAX_TIMELINE_DAYS) return days.map((date) => ({ date, count: counts.get(date)! }));
  const out: ResponseDay[] = [];
  for (let i = 0; i < span; i++) {
    const date = new Date(first.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, count: counts.get(date) ?? 0 });
  }
  return out;
}

/** "18–24" before "25–34", "Under 18" first, "65+" last; otherwise by group size. */
function orderGroups(groups: CrossTabGroup[], by: string): CrossTabGroup[] {
  if (/age|income/i.test(by)) {
    const lead = (l: string) => (/under|less than/i.test(l) ? -1 : Number(l.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER));
    return [...groups].sort((a, b) => lead(a.label) - lead(b.label) || a.label.localeCompare(b.label));
  }
  return [...groups].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
}

/** Answers that aren't a group to compare ("Prefer not to say"). */
const NOT_A_GROUP = /prefer not|rather not|not say|n\/a|^none$|^other$/i;

/**
 * Each opinion question split by each demographic question, keeping the
 * splits where the groups differ most. Groups under 5 people are masked.
 */
export function crossTabs(csv: string, figures: AnalysisFigures, demographicIds: string[]): CrossTab[] {
  if (demographicIds.length === 0) return [];
  const table = parseCsv(csv);
  if (table.length < 2) return [];
  const [header, ...rows] = table;
  const indexOf = new Map(header.map((h, i) => [h.trim(), i]));
  const demo = new Set(demographicIds);
  const byCols = figures.columns.filter((c) => demo.has(c.id));
  const questions = figures.columns.filter(
    (c) =>
      !demo.has(c.id) &&
      !c.note &&
      ((ratingScale(c) != null) || (c.kind === "choice" && (c.counts?.length ?? 0) >= 2 && (c.counts?.length ?? 0) <= 8)),
  );

  const candidates: { tab: CrossTab; spread: number }[] = [];
  for (const by of byCols) {
    const bi = indexOf.get(by.name);
    if (bi == null) continue;
    for (const q of questions) {
      const qi = indexOf.get(q.name);
      if (qi == null) continue;
      const scale = ratingScale(q);
      const answer = scale == null ? q.counts![0].label : undefined;
      const acc = new Map<string, { n: number; sum: number }>();
      let total = 0;
      let totalSum = 0;
      for (const r of rows) {
        const g = (r[bi] ?? "").trim();
        const v = (r[qi] ?? "").trim();
        if (!g || !v || NOT_A_GROUP.test(g)) continue;
        const x = scale != null ? Number(v) : v === answer ? 1 : 0;
        if (!Number.isFinite(x)) continue;
        const a = acc.get(g) ?? { n: 0, sum: 0 };
        a.n++;
        a.sum += x;
        acc.set(g, a);
        total++;
        totalSum += x;
      }
      if (total === 0) continue;
      // "Overall" covers the shown groups only: with a hidden group inside it,
      // the shown groups' sizes and values would let anyone work out the
      // hidden group's figure.
      for (const a of acc.values()) {
        if (a.n < CROSSTAB_MIN_GROUP) {
          total -= a.n;
          totalSum -= a.sum;
        }
      }
      const value = (sum: number, n: number) => (scale != null ? Math.round((sum / n) * 100) / 100 : round1((sum / n) * 100));
      const groups = orderGroups(
        [...acc.entries()].map(([label, a]) =>
          a.n < CROSSTAB_MIN_GROUP ? { label, n: 0, masked: true, value: null } : { label, n: a.n, value: value(a.sum, a.n) },
        ),
        by.name,
      );
      const shown = groups.filter((g) => !g.masked).map((g) => g.value!);
      if (shown.length < 2) continue;
      const spread = (Math.max(...shown) - Math.min(...shown)) / (scale != null ? scale : 100);
      candidates.push({
        spread,
        tab: {
          column: q.id,
          question: strip(q.name),
          by: by.name,
          measure: scale != null ? "mean" : "pct",
          answer,
          scale_max: scale ?? undefined,
          overall: value(totalSum, total),
          groups,
        },
      });
    }
  }
  // The splits that say the most, at most one per question.
  const seen = new Set<string>();
  return candidates
    .sort((a, b) => b.spread - a.spread)
    .filter(({ tab }) => (seen.has(tab.column) ? false : (seen.add(tab.column), true)))
    .slice(0, MAX_CROSSTABS)
    .map(({ tab }) => tab);
}

export function buildAdvancedAnalysis(
  csv: string,
  figures: AnalysisFigures,
  demographicIds: string[],
  submittedAt: string[],
): AdvancedAnalysis {
  const demo = new Set(demographicIds);
  return {
    version: 1,
    timeline: responseTimeline(submittedAt),
    scores: figures.columns.filter((c) => !demo.has(c.id)).map(netScore).filter((s): s is NetScore => s != null),
    crosstabs: crossTabs(csv, figures, demographicIds),
  };
}

/* ---------- render-time statistics ---------- */

/**
 * ± percentage points at 95% confidence for a share of `n` answers, worst
 * case (50%). Null under 5 answers, where any margin is meaningless.
 */
export function marginOfError(n: number): number | null {
  return n >= CROSSTAB_MIN_GROUP ? round1(98 / Math.sqrt(n)) : null;
}

export type Significance = "significant" | "not_significant" | "too_few";

const Z95 = 1.96;
/** Below this many answers on either side, a test isn't worth stating. */
const MIN_TEST_N = 10;

/** Two-proportion z-test on a before/after answer share. */
export function proportionChange(prePct: number, preN: number, postPct: number, postN: number): Significance {
  if (preN < MIN_TEST_N || postN < MIN_TEST_N) return "too_few";
  const p1 = prePct / 100;
  const p2 = postPct / 100;
  const pooled = (p1 * preN + p2 * postN) / (preN + postN);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / preN + 1 / postN));
  if (se === 0) return "not_significant";
  return Math.abs(p2 - p1) / se >= Z95 ? "significant" : "not_significant";
}

/** Welch z-test on a before/after average; needs both spreads (reports from Dec 2026 on). */
export function meanChange(item: ComparisonItem): Significance | null {
  if (item.pre_mean == null || item.post_mean == null || item.pre_sd == null || item.post_sd == null) return null;
  if (item.pre_answered < MIN_TEST_N || item.post_answered < MIN_TEST_N) return "too_few";
  const se = Math.sqrt(item.pre_sd ** 2 / item.pre_answered + item.post_sd ** 2 / item.post_answered);
  if (se === 0) return item.pre_mean === item.post_mean ? "not_significant" : "significant";
  return Math.abs(item.post_mean - item.pre_mean) / se >= Z95 ? "significant" : "not_significant";
}

export const SIGNIFICANCE_LABEL: Record<Significance, string> = {
  significant: "Real change",
  not_significant: "Within chance",
  too_few: "Too few to test",
};

export const SIGNIFICANCE_HINT =
  "“Real change” means a difference this size would be unlikely (under 5% chance) if nothing had changed — a standard 95% significance test. “Within chance” means it could be the luck of who answered.";

/** The comparison with each change tested — for the AI input and the Word export. */
export function annotateComparison(items: ComparisonItem[]) {
  return items.map((item) =>
    item.kind === "number"
      ? { ...item, significance: meanChange(item) }
      : {
          ...item,
          rows: (item.rows ?? []).map((r) => ({
            ...r,
            significance: proportionChange(r.pre_pct, item.pre_answered, r.post_pct, item.post_answered),
          })),
        },
  );
}
