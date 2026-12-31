import { parseCsv, type AnalysisFigures, type ColumnFigures } from "./figures";
import { ratingScale } from "./advanced";
import { benjaminiHochberg, fisherP, welchP, type Spread } from "./stats";
import { buildDrivers, buildHeatmaps } from "./insights";

/**
 * Cross-question and demographic analysis (client, 24 Dec): every answer split
 * by who answered and by how they answered another question. Computed here, in
 * code, from the respondent rows while the file is in memory; the AI only
 * chooses which of these to talk about. Pure, so it can be tested directly.
 */

/** Smallest demographic group shown: the rule for admins and brands (0060, 0115). */
export const MIN_DEMOGRAPHIC_GROUP = 5;
/** Splits by another answer keep the same minimum. */
export const MIN_ANSWER_GROUP = 5;
/**
 * The playground answers what the admin asked for however few people replied,
 * so its groups go down to two (never one person), marked as small. The
 * brand's copy hides the demographic ones under 5 (suppressSmallGroups).
 */
export const MIN_PLAYGROUND_GROUP = 2;
/** Fewer than this in either group and a difference isn't tested. */
const MIN_TEST_N = 10;
const MAX_PER_LAYER = 20;
const MAX_PER_QUESTION = 2;
const MAX_ANSWERS = 6;

export interface BreakdownGroup {
  label: string;
  /** 0 when hidden. */
  n: number;
  masked?: boolean;
  /** % of the group giving each of `answers`, in order. */
  pcts: number[];
  /** Average rating, for rating questions. */
  mean?: number;
}

export interface Breakdown {
  /** Stable id the AI's sections point at ("x1"). */
  id: string;
  by: string;
  column: string;
  byName: string;
  question: string;
  demographic: boolean;
  /** Two demographics together (age and gender): the second layer. */
  combined?: boolean;
  /** share: parts of 100%; multi: several picks allowed; mean: average rating. */
  measure: "share" | "multi" | "mean";
  answers: string[];
  scale_max?: number;
  /** Is the widest gap bigger than chance, allowing for every split compared? */
  evidence: "clear" | "could_be_chance" | "too_few";
  groups: BreakdownGroup[];
}

const DEMOGRAPHIC =
  /^(age( band| range| group)?|gender|country|income( band| range)?)$|\bage (range|group|band)\b|your age\b|your gender\b|\bincome\b|country do you|where do you live/i;
const NOT_A_GROUP = /prefer not|rather not|not say|^n\/a$/i;
const OTHER_TYPED = /^(Other\b[^:;]*?):\s+.+$/i;

export function demographicColumns(figures: AnalysisFigures): string[] {
  return figures.columns.filter((c) => c.kind === "choice" && DEMOGRAPHIC.test(c.name.trim())).map((c) => c.id);
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const strip = (q: string) => q.replace(/^Q\d+[a-z]*\d*\.\s*/i, "");
const range = (values: number[]) => Math.max(...values) - Math.min(...values);

/**
 * Hidden groups that add up to fewer than 5 people can be worked out by taking
 * the shown groups away from the total, so the smallest shown groups are
 * hidden with them until they can't. `size` gives a hidden group's real size.
 */
export function hideSmallGroups(groups: BreakdownGroup[], size: (g: BreakdownGroup) => number = (g) => g.n): BreakdownGroup[] {
  const hidden = new Set(groups.filter((g) => g.masked || g.n < MIN_DEMOGRAPHIC_GROUP));
  if (hidden.size) {
    const shown = groups.filter((g) => !hidden.has(g)).sort((a, b) => a.n - b.n);
    let total = [...hidden].reduce((s, g) => s + size(g), 0);
    while (total < MIN_DEMOGRAPHIC_GROUP && shown.length) {
      const next = shown.shift()!;
      hidden.add(next);
      total += next.n;
    }
  }
  return groups.map((g) => (hidden.has(g) ? { label: g.label, n: 0, masked: true, pcts: [] } : g));
}

/** "Age band" and "Which age range are you in?" hold the same split: keep one. */
const signature = (c: ColumnFigures) => (c.counts ?? []).map((r) => `${r.label}:${r.count}`).sort().join("|");

export function buildBreakdowns(
  csv: string,
  figures: AnalysisFigures,
  demographicIds: string[],
  minGroup = MIN_DEMOGRAPHIC_GROUP,
): Breakdown[] {
  const table = parseCsv(csv);
  if (table.length < 2) return [];
  const [header, ...rows] = table;
  const indexOf = new Map(header.map((h, i) => [h.trim() || `Column ${i + 1}`, i]));
  const demo = new Set(demographicIds);

  const seen = new Set<string>();
  const splitters = figures.columns.filter((c) => {
    const options = c.counts?.length ?? 0;
    if (c.kind !== "choice" || c.note || options < 2 || options > 6) return false;
    const key = signature(c);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const questions = figures.columns.filter(
    (c) =>
      !demo.has(c.id) &&
      !c.note &&
      (((c.kind === "choice" || c.kind === "multi") && (c.counts?.length ?? 0) >= 2) || ratingScale(c) != null),
  );

  interface Split {
    id: string;
    name: string;
    demographic: boolean;
    combined?: boolean;
    key: string;
    of: (row: string[]) => string;
  }
  const valueOf = (i: number) => (r: string[]) => {
    const v = (r[i] ?? "").trim().replace(OTHER_TYPED, "$1");
    return NOT_A_GROUP.test(v) ? "" : v;
  };
  const splits: Split[] = splitters.flatMap((c) => {
    const i = indexOf.get(c.name);
    return i == null ? [] : [{ id: c.id, name: strip(c.name), demographic: demo.has(c.id), key: signature(c), of: valueOf(i) }];
  });
  // Second layer: demographics in pairs ("Woman · 25-34").
  const people = splits.filter((s) => s.demographic).slice(0, 3);
  people.forEach((a, i) =>
    people.slice(i + 1).forEach((b) =>
      splits.push({
        id: `${a.id}+${b.id}`,
        name: `${a.name} and ${b.name}`,
        demographic: true,
        combined: true,
        key: "",
        of: (r) => {
          const x = a.of(r);
          const y = b.of(r);
          return x && y ? `${x} · ${y}` : "";
        },
      }),
    ),
  );

  const candidates: { b: Omit<Breakdown, "id">; spread: number; p: number }[] = [];
  for (const by of splits) {
    const isDemo = by.demographic;
    const min = Math.min(minGroup, isDemo ? MIN_DEMOGRAPHIC_GROUP : MIN_ANSWER_GROUP);
    for (const q of questions) {
      const qi = indexOf.get(q.name);
      if (qi == null || q.id === by.id || signature(q) === by.key) continue;
      const scale = ratingScale(q);
      const measure = scale != null ? "mean" : q.kind === "multi" ? "multi" : "share";
      const labels = scale != null ? [] : q.counts!.map((r) => r.label);
      const answers = labels.length > MAX_ANSWERS ? labels.slice(0, MAX_ANSWERS - 1) : labels;
      const folded = labels.length > answers.length && measure === "share";
      const otherLabel = labels.find((l) => /^other\b/i.test(l));

      const acc = new Map<string, { n: number; sum: number; squares: number; hits: number[] }>();
      for (const r of rows) {
        const g = by.of(r);
        const v = (r[qi] ?? "").trim();
        if (!g || !v) continue;
        const x = scale != null ? Number(v) : 0;
        if (!Number.isFinite(x)) continue;
        const a = acc.get(g) ?? { n: 0, sum: 0, squares: 0, hits: new Array(answers.length + (folded ? 1 : 0)).fill(0) };
        a.n++;
        a.sum += x;
        a.squares += x * x;
        if (scale == null) {
          const picks = (measure === "multi" ? v.split("; ") : [v]).map((p) => {
            const t = p.trim();
            return otherLabel && !labels.includes(t) && OTHER_TYPED.test(t) ? otherLabel : t;
          });
          for (const p of new Set(picks)) {
            const i = answers.indexOf(p);
            if (i >= 0) a.hits[i]++;
            else if (folded) a.hits[answers.length]++;
          }
        }
        acc.set(g, a);
      }

      const all: BreakdownGroup[] = [...acc.entries()]
        .sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))
        .map(([label, a]) =>
          a.n < min
            ? { label, n: 0, masked: true, pcts: [] }
            : {
                label,
                n: a.n,
                pcts: a.hits.map((h) => round1((h / a.n) * 100)),
                ...(scale != null ? { mean: Math.round((a.sum / a.n) * 100) / 100 } : {}),
              },
        );
      const groups =
        !isDemo || min < MIN_DEMOGRAPHIC_GROUP ? all : hideSmallGroups(all, (g) => acc.get(g.label)?.n ?? 0);
      const shown = groups.filter((g) => !g.masked);
      if (shown.length < 2) continue;
      // Two people-hiding layers at once can't be protected by hiding one more.
      if (by.combined && min >= MIN_DEMOGRAPHIC_GROUP && groups.some((g) => g.masked)) continue;

      // Every pair of groups big enough to test, on every answer.
      const testable = shown.filter((g) => g.n >= MIN_TEST_N).map((g) => acc.get(g.label)!);
      const ps: number[] = [];
      testable.forEach((a, i) =>
        testable.slice(i + 1).forEach((b) => {
          if (scale != null) {
            const stats = (v: typeof a): Spread => ({ n: v.n, mean: v.sum / v.n, variance: (v.squares - v.sum ** 2 / v.n) / (v.n - 1) });
            ps.push(welchP(stats(a), stats(b)));
          } else a.hits.forEach((h, k) => ps.push(fisherP(h, a.n, b.hits[k], b.n)));
        }),
      );
      const p = ps.length ? Math.min(1, Math.min(...ps) * ps.length) : NaN;
      const spread =
        scale != null
          ? range(shown.map((g) => g.mean!)) / scale
          : Math.max(...shown[0].pcts.map((_, i) => range(shown.map((g) => g.pcts[i])))) / 100;
      candidates.push({
        spread,
        p,
        b: {
          evidence: "too_few",
          by: by.id,
          column: q.id,
          byName: by.name,
          combined: by.combined,
          question: strip(q.name),
          demographic: isDemo,
          measure,
          answers: folded ? [...answers, "All other answers"] : answers,
          scale_max: scale ?? undefined,
          groups,
        },
      });
    }
  }

  const tested = candidates.filter((c) => !Number.isNaN(c.p));
  benjaminiHochberg(tested.map((c) => c.p)).forEach((clear, i) => {
    tested[i].b.evidence = clear ? "clear" : "could_be_chance";
  });
  const strength = (c: (typeof candidates)[number]) => (c.b.evidence === "clear" ? 1 : 0);

  // Demographic splits first, then differences that hold up, then the biggest differences, a few per question.
  const perQuestion = new Map<string, number>();
  const perLayer = new Map<string, number>();
  return candidates
    .sort((a, b) => Number(b.b.demographic) - Number(a.b.demographic) || strength(b) - strength(a) || b.spread - a.spread)
    .filter(({ b }) => {
      const layer = `${b.column}|${b.demographic}|${!!b.combined}`;
      const n = perQuestion.get(layer) ?? 0;
      perQuestion.set(layer, n + 1);
      if (n >= MAX_PER_QUESTION) return false;
      const whole = `${b.demographic}|${!!b.combined}`;
      const total = perLayer.get(whole) ?? 0;
      perLayer.set(whole, total + 1);
      return total < MAX_PER_LAYER;
    })
    .map(({ b }, i) => ({ id: `x${i + 1}`, ...b }));
}

/** Adds the demographic columns and the breakdowns to a report's figures. */
export function withBreakdowns(
  csv: string,
  figures: AnalysisFigures,
  { demographicIds, minGroup = MIN_DEMOGRAPHIC_GROUP }: { demographicIds?: string[]; minGroup?: number } = {},
): AnalysisFigures {
  const demographic = demographicIds?.length ? demographicIds : demographicColumns(figures);
  return {
    ...figures,
    demographic,
    breakdowns: buildBreakdowns(csv, figures, demographic, minGroup),
    drivers: buildDrivers(csv, figures),
    heatmaps: buildHeatmaps(csv, figures, demographic, minGroup),
  };
}

/** The breakdowns a report's text didn't already show, for the analysis block:
 *  one per question by demographic, and one per question by another answer. */
export function unshownBreakdowns(figures: AnalysisFigures, used: Iterable<string>, limit = 6): Breakdown[] {
  const skip = new Set(used);
  const pick = (demographic: boolean, combined = false) => {
    const seen = new Set<string>();
    return (figures.breakdowns ?? [])
      .filter((b) => b.demographic === demographic && !!b.combined === combined && !skip.has(b.id))
      .filter((b) => (seen.has(b.column) ? false : (seen.add(b.column), true)))
      .slice(0, limit);
  };
  return [...pick(true), ...pick(true, true), ...pick(false)];
}

/**
 * The plain-English conclusion under a split: the widest gap between two
 * groups, and whether it stands out from chance once every split compared is
 * allowed for (`evidence`).
 */
const VERDICT: Record<Breakdown["evidence"], string> = {
  clear: "likely a real difference",
  could_be_chance: "could be chance",
  too_few: "early sign only: too few people to be sure",
};

export function takeaway(b: Breakdown): string {
  const groups = b.groups.filter((g) => !g.masked);
  if (b.measure === "mean") {
    const sorted = [...groups].sort((x, y) => y.mean! - x.mean!);
    const [top, low] = [sorted[0], sorted[sorted.length - 1]];
    if (top.mean === low.mean) return "All groups rate this the same on average.";
    return `${top.label} rate this highest (${top.mean}), ${low.label} lowest (${low.mean}) — ${VERDICT[b.evidence]}.`;
  }
  let best = { gap: 0, i: 0, hi: groups[0], lo: groups[0] };
  b.answers.forEach((_, i) => {
    const sorted = [...groups].sort((x, y) => y.pcts[i] - x.pcts[i]);
    const gap = sorted[0].pcts[i] - sorted[sorted.length - 1].pcts[i];
    if (gap > best.gap) best = { gap, i, hi: sorted[0], lo: sorted[sorted.length - 1] };
  });
  if (best.gap < 5) return "The groups answer this much the same way.";
  const { hi, lo, i } = best;
  return `Widest gap: “${b.answers[i]}” — ${hi.label} ${hi.pcts[i]}% against ${lo.label} ${lo.pcts[i]}% (${VERDICT[b.evidence]}).`;
}
