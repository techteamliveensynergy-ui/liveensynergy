import { parseCsv, type AnalysisFigures, type ColumnFigures } from "./figures";
import { ratingScale } from "./advanced";
import { hideSmallGroups, MIN_ANSWER_GROUP, MIN_DEMOGRAPHIC_GROUP } from "./breakdowns";
import { benjaminiHochberg, correlationP } from "./stats";

/**
 * Further report analyses (client, 24 Dec), each produced only when the survey
 * has the data for it: ratings ranked side by side, which ratings move with
 * the outcome question (recommend / purchase), and a heatmap of ratings by
 * group. Computed in code from the respondent rows; pure.
 */

/** Fewer paired answers than this and there is no correlation to speak of. */
const MIN_DRIVER_N = 3;
const MAX_HEATMAPS = 3;

export interface Driver {
  question: string;
  /** Correlation with the outcome, -1…1. */
  r: number;
  /** Average as a % of the scale, so 5- and 10-point ratings compare. */
  score: number;
  answered: number;
  /** Holds up against chance, allowing for every rating compared. */
  clear: boolean;
}

export interface DriverAnalysis {
  outcome: string;
  answered: number;
  items: Driver[];
}

export interface Heatmap {
  byName: string;
  demographic: boolean;
  groups: { label: string; n: number }[];
  /** score: % of scale; mean: the average shown. */
  rows: { question: string; cells: { mean: number; score: number }[] }[];
}

export interface RatingRank {
  question: string;
  mean: number;
  scale_max: number;
  score: number;
  answered: number;
}

const strip = (q: string) => q.replace(/^Q\d+[a-z]*\d*\.\s*/i, "").replace(/^How would you rate[^—]*—\s*/i, "");
const round2 = (n: number) => Math.round(n * 100) / 100;
const scoreOf = (mean: number, scaleMax: number) => Math.round((mean / scaleMax) * 100);

/** Every rating question, best first. Needs only the stored figures, so older reports get it too. */
export function ratingRanking(figures: AnalysisFigures): RatingRank[] {
  return figures.columns
    .flatMap((c) => {
      const scale = ratingScale(c);
      return scale && c.mean != null
        ? [{ question: strip(c.name), mean: c.mean, scale_max: scale, score: scoreOf(c.mean, scale), answered: c.answered }]
        : [];
    })
    .sort((a, b) => b.score - a.score);
}

function rowsByHeader(csv: string) {
  const [header = [], ...rows] = parseCsv(csv);
  const index = new Map(header.map((h, i) => [h.trim() || `Column ${i + 1}`, i]));
  return (c: ColumnFigures) => {
    const i = index.get(c.name);
    return i == null ? [] : rows.map((r) => (r[i] ?? "").trim());
  };
}

function correlation(pairs: [number, number][]): number | null {
  const n = pairs.length;
  const mx = pairs.reduce((s, p) => s + p[0], 0) / n;
  const my = pairs.reduce((s, p) => s + p[1], 0) / n;
  let xy = 0;
  let xx = 0;
  let yy = 0;
  for (const [x, y] of pairs) {
    xy += (x - mx) * (y - my);
    xx += (x - mx) ** 2;
    yy += (y - my) ** 2;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null;
}

export function buildDrivers(csv: string, figures: AnalysisFigures): DriverAnalysis | null {
  const ratings = figures.columns.filter((c) => ratingScale(c) != null);
  const outcome =
    ratings.find((c) => /recommend/i.test(c.name)) ?? ratings.find((c) => /likely.*(purchase|buy|attend|try)/i.test(c.name));
  if (!outcome) return null;
  const values = rowsByHeader(csv);
  const target = values(outcome);
  const items = ratings
    .filter((c) => c !== outcome)
    .flatMap((c) => {
      const pairs = values(c).flatMap((v, i): [number, number][] => {
        const x = Number(v);
        const y = Number(target[i]);
        return v && target[i] && Number.isFinite(x) && Number.isFinite(y) ? [[x, y]] : [];
      });
      if (pairs.length < MIN_DRIVER_N) return [];
      const r = correlation(pairs);
      return r == null
        ? []
        : [{ question: strip(c.name), r: round2(r), score: scoreOf(c.mean!, ratingScale(c)!), answered: pairs.length, clear: false, p: correlationP(r, pairs.length) }];
    })
    .sort((a, b) => b.r - a.r);
  benjaminiHochberg(items.map((i) => i.p)).forEach((clear, i) => (items[i].clear = clear));
  return items.length >= 2 ? { outcome: strip(outcome.name), answered: outcome.answered, items: items.map(({ p: _p, ...i }) => i) } : null;
}

/** Average rating for each group of up to three splitting questions, demographic ones first. */
export function buildHeatmaps(csv: string, figures: AnalysisFigures, demographicIds: string[], minGroup = MIN_DEMOGRAPHIC_GROUP): Heatmap[] {
  const ratings = figures.columns.filter((c) => ratingScale(c) != null);
  if (ratings.length < 2) return [];
  const demo = new Set(demographicIds);
  const values = rowsByHeader(csv);
  const answers = ratings.map((c) => values(c));
  const seen = new Set<string>();
  const out: (Heatmap & { spread: number })[] = [];

  for (const by of figures.columns) {
    const options = by.counts?.length ?? 0;
    if (by.kind !== "choice" || by.note || options < 2 || options > 6) continue;
    const key = by.counts!.map((c) => `${c.label}:${c.count}`).sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const demographic = demo.has(by.id);
    const min = Math.min(minGroup, demographic ? MIN_DEMOGRAPHIC_GROUP : MIN_ANSWER_GROUP);
    const labels = values(by);
    const groups = by.counts!.map((c) => c.label).filter((l) => !/prefer not|rather not|not say/i.test(l));
    const members = groups.map((g) => labels.flatMap((l, i) => (l === g ? [i] : [])));
    const hidden = new Set(
      demographic && min >= MIN_DEMOGRAPHIC_GROUP
        ? hideSmallGroups(groups.map((label, i) => ({ label, n: members[i].length, pcts: [] }))).filter((g) => g.masked).map((g) => g.label)
        : [],
    );
    const shown = groups.map((label, i) => ({ label, rows: members[i] })).filter((g) => g.rows.length >= min && !hidden.has(g.label));
    if (shown.length < 2) continue;

    let spread = 0;
    const rows = ratings.flatMap((c, qi) => {
      const cells = shown.map((g) => {
        const xs = g.rows.map((i) => answers[qi][i]).filter((v) => v !== "").map(Number).filter(Number.isFinite);
        if (xs.length < min) return null;
        const mean = xs.reduce((s, n) => s + n, 0) / xs.length;
        return { mean: round2(mean), score: scoreOf(mean, ratingScale(c)!) };
      });
      if (cells.some((x) => x == null)) return [];
      const scores = cells.map((x) => x!.score);
      spread = Math.max(spread, Math.max(...scores) - Math.min(...scores));
      return [{ question: strip(c.name), cells: cells as { mean: number; score: number }[] }];
    });
    if (rows.length < 2) continue;
    out.push({ byName: strip(by.name), demographic, groups: shown.map((g) => ({ label: g.label, n: g.rows.length })), rows, spread });
  }
  return out
    .sort((a, b) => Number(b.demographic) - Number(a.demographic) || b.spread - a.spread)
    .slice(0, MAX_HEATMAPS)
    .map(({ spread: _spread, ...h }) => h);
}
