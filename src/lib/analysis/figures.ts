/**
 * AI survey analysis playground (14 Oct standup) — the numbers half. An
 * uploaded CSV is parsed and summarised HERE, in code: counts, percentages,
 * averages. The model only ever sees these figures plus a sample of written
 * answers, and its charts can only point at figures we computed, so nothing in
 * a report is a number the model made up — and the cost stays small however
 * many rows the file has.
 *
 * Written for the platform's own "One row per respondent" export
 * (/dashboard/admin/surveys/[id]/export?file=responses) but works on any
 * one-row-per-respondent CSV.
 */

/** Under Vercel's 4.5 MB request-body limit, with room for the form fields. */
export const ANALYSIS_MAX_BYTES = 4 * 1024 * 1024;
export const ANALYSIS_MAX_ROWS = 20_000;

/** RFC 4180 parse: quoted fields, doubled quotes, CRLF/LF, a leading BOM. */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

/** Column headers that look like they identify a person — dropped before
 *  anything is analysed or sent anywhere. Deliberately broad. */
const PERSONAL = [
  /e-?mail/i,
  /phone|mobile|tel(ephone)?\b|whats\s?app/i,
  /\b(first|last|full|sur|given|family|user)\s?name\b/i,
  /^name$/i,
  /\baddress\b|post\s?code|zip\b/i,
  /\bip\b|ip address/i,
  /date of birth|\bdob\b|birthday/i,
  /respondent id|person id|user id|account id|participant id/i,
  /instagram|twitter|tiktok|handle\b/i,
  /card|iban|sort code|account number/i,
];

/** Bookkeeping columns from our own export that say nothing about opinions. */
const META = [
  /^source$/i,
  /^started$/i,
  /^submitted$/i,
  /^time taken/i,
  /^questions (answered|total)$/i,
  /^over the limit/i,
  /^got a code$/i,
  /^quality (status|score)$/i,
  /^Q\d+[a-z]*\d* time \(seconds\)$/i,
];

/**
 * Header names of identifier / timestamp columns (L-12). These carry no
 * opinion, so analysing them as a "choice" column just produces a chart with
 * one bar per respondent. Matched on the whole header, so "Paid" or "Valid
 * ticket?" are not caught but "ID", "Response ID" and "uuid" are.
 */
const ID_LIKE_HEADER = [
  /^(#|no\.?|row|index|id)$/i,
  /(^|[\s_-])(id|uuid|guid)$/i,
  /^(respondent|response|participant|submission|record|row|ref(erence)?)(\s|_|-)?(id|no|number|ref)?$/i,
  /\b(timestamp|date\s?time|created\s?at|submitted\s?at|started\s?at|updated\s?at)\b/i,
];
const UUID_VALUE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATETIME_VALUE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?/;

/**
 * Decides what a column is BEFORE any statistics are computed. Pure: header
 * and non-empty values in, a verdict out, so it can be unit-tested directly.
 *
 *  - "id":     identifier or timestamp - leave it out of the analysis.
 *  - "text":   free-text answers - sample them for the model, no tallies.
 *  - "other":  let figuresFor() decide number / choice / multi.
 *
 * Why not "all values unique => id" alone: a free-text column is also all
 * unique. So long / multi-word answers are classed as text first, and only
 * short single-token unique values (codes, UUIDs, PER-... pseudonyms,
 * 1..n row numbers) are treated as identifiers.
 */
export function inferColumnType(header: string, values: string[]): "id" | "text" | "other" {
  const name = header.trim();
  if (ID_LIKE_HEADER.some((re) => re.test(name))) return "id";
  if (values.length === 0) return "other";

  const n = values.length;
  const share = (pred: (v: string) => boolean) => values.filter(pred).length / n;

  // Values that are plainly identifiers or timestamps, whatever the header.
  if (share((v) => UUID_VALUE.test(v)) > 0.8) return "id";
  if (n >= 3 && share((v) => ISO_DATETIME_VALUE.test(v) && v.length >= 10) > 0.9) return "id";

  const distinct = new Set(values).size;
  const avgLen = values.reduce((sum, v) => sum + v.length, 0) / n;
  const avgWords = values.reduce((sum, v) => sum + v.split(/\s+/).filter(Boolean).length, 0) / n;
  const numeric = share((v) => Number.isFinite(Number(v.replace(/[£$,%]/g, "")))) >= 0.9;

  // Sequential integers 1..n (a row counter) - numeric but not an opinion.
  if (numeric && n >= 5 && distinct === n) {
    const nums = values.map(Number).sort((a, b) => a - b);
    if (nums.every((x, i) => Number.isInteger(x) && (i === 0 || x === nums[i - 1] + 1))) return "id";
  }
  if (numeric) return "other";

  // A few answers given again and again are options, however long their
  // wording ("No, this is the first time I've come across it.").
  if (isFixedAnswers(values)) return "other";

  // Free text: long or multi-word answers, or a high share of one-off answers
  // across enough rows that it cannot be a fixed option list.
  const longShare = share((v) => v.length > 60);
  if (avgLen > 40 || avgWords >= 6 || longShare >= 0.2) return "text";
  if (n >= 8 && distinct / n > 0.6 && avgWords >= 2.5) return "text";

  // Short, single-token and every one different: a code, not an answer.
  if (n >= 5 && distinct === n && avgWords < 2.5) return "id";

  return "other";
}

/** Do these look like picks from a short list rather than typed answers? */
function isFixedAnswers(values: string[]): boolean {
  const distinct = new Set(values.map((v) => v.trim())).size;
  return values.length >= 4 && distinct <= 12 && distinct <= values.length * 0.5;
}

/**
 * Is a column with a personal-sounding header really a question about opinions
 * ("Did you see us on Instagram?", "Would you use a loyalty card?")? Yes when
 * the survey says it's a fixed-answer question, or the file's answers are
 * repeated options or a 0-10 rating. Anything typed still counts as personal.
 */
function isOpinionDespiteHeader(name: string, values: string[], hint?: ColumnHint): boolean {
  if (hint) return hint.type === "choice" || hint.type === "multi" || hint.type === "ranking" || hint.scaleMax != null;
  if (!/^Q\d+[a-z]*\d*\.\s|\?\s*$/i.test(name)) return false;
  if (values.some((v) => /\S+@\S+\.\S+|\d{6,}/.test(v))) return false;
  return isFixedAnswers(values);
}

export type ColumnKind = "number" | "choice" | "multi" | "text";

export interface ColumnFigures {
  /** Stable id the model's chart references point at ("c3"). */
  id: string;
  name: string;
  kind: ColumnKind;
  answered: number;
  /** choice / multi / number-with-few-values: label → count, largest first.
   *  `masked`: a demographic group under 5 people on the brand's copy — shown
   *  as "<5" (campaign-report.ts, suppressSmallGroups). */
  counts?: { label: string; count: number; pct: number; masked?: boolean }[];
  /** number */
  mean?: number;
  median?: number;
  min?: number;
  max?: number;
  /** number: sample standard deviation (reports from Dec 2026 on; used to test a before/after change). */
  sd?: number;
  /** text: a sample of answers, for the model to read. choice / multi: the
   *  typed "Other — please specify" answers, which are counted as one "Other". */
  samples?: string[];
  /** The top of the scale as the survey set it (known question types only). */
  scale_max?: number;
  /** How to read the chart, when it isn't obvious (a ranking question). */
  note?: string;
}

/**
 * What the survey itself says a column is (the automatic report knows every
 * question's type). Without it the type is guessed from the answers, which
 * used to read a multi-select where few people ticked two options as single
 * choice — "A", "A; B" and "B; A" became separate answers.
 */
export interface ColumnHint {
  type: "choice" | "multi" | "number" | "text" | "ranking";
  /** The "Other — please specify" label, so typed answers fold into it. */
  otherLabel?: string;
  /** A rating's "Not applicable" label: left out of the average. */
  naLabel?: string;
  /** A rating question's own top of scale, so nobody answering high doesn't shrink it. */
  scaleMax?: number;
}

export interface AnalysisFigures {
  rows: number;
  columns: ColumnFigures[];
  dropped: string[];
  skipped: string[];
  /** Automatic Campaign Performance Report (0127): cover, measurement and
   *  pre/post comparison, all computed in code. Absent on playground reports. */
  report?: import("./campaign-report").CampaignReportMeta;
  /** Demographic column ids, and every split computed for this report
   *  (breakdowns.ts). Absent on reports made before 24 Dec 2026. */
  demographic?: string[];
  breakdowns?: import("./breakdowns").Breakdown[];
  drivers?: import("./insights").DriverAnalysis | null;
  heatmaps?: import("./insights").Heatmap[];
}

const round = (n: number, dp = 1) => Math.round(n * 10 ** dp) / 10 ** dp;

export function summariseCsv(text: string, hints: Record<string, ColumnHint> = {}): AnalysisFigures {
  const table = parseCsv(text);
  if (table.length < 2) throw new Error("The file needs a header row and at least one response.");
  const [header, ...rows] = table;
  if (rows.length > ANALYSIS_MAX_ROWS) {
    throw new Error(`The file has ${rows.length.toLocaleString("en-GB")} rows — ${ANALYSIS_MAX_ROWS.toLocaleString("en-GB")} at most.`);
  }

  const dropped: string[] = [];
  const skipped: string[] = [];
  const columns: ColumnFigures[] = [];

  header.forEach((rawName, col) => {
    const name = rawName.trim() || `Column ${col + 1}`;
    const answers = rows.map((r) => (r[col] ?? "").trim()).filter((v) => v !== "");
    if (PERSONAL.some((re) => re.test(name)) && !isOpinionDespiteHeader(name, answers, hints[name])) {
      dropped.push(name);
      return;
    }
    if (META.some((re) => re.test(name))) {
      skipped.push(name);
      return;
    }
    const values = answers;
    if (values.length === 0) {
      skipped.push(name);
      return;
    }
    // A column whose answers look like email addresses is personal whatever
    // its header says.
    if (values.filter((v) => /\S+@\S+\.\S+/.test(v)).length > values.length * 0.3) {
      dropped.push(name);
      return;
    }
    const hint = hints[name];
    if (hint) {
      columns.push(figuresFor(`c${columns.length + 1}`, name, values, hint.type === "text", hint));
      return;
    }
    const inferred = inferColumnType(name, values);
    if (inferred === "id") {
      // Identifiers / timestamps say nothing about opinions: listed as
      // skipped, never analysed.
      skipped.push(name);
      return;
    }
    columns.push(figuresFor(`c${columns.length + 1}`, name, values, inferred === "text"));
  });

  return { rows: rows.length, columns, dropped, skipped };
}

function tally(values: string[], total: number) {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({ label, count, pct: round((count / total) * 100) }));
}

/** "Other: Pepsi" → "Other", keeping "Pepsi" as a sample. */
const OTHER_TYPED = /^(Other\b[^:;]*?):\s+(.+)$/i;

function foldOther(parts: string[], otherLabel?: string) {
  const typed: string[] = [];
  const folded = parts.map((p) => {
    if (otherLabel && p.startsWith(`${otherLabel}: `)) {
      typed.push(p.slice(otherLabel.length + 2));
      return otherLabel;
    }
    const m = !otherLabel ? p.match(OTHER_TYPED) : null;
    if (m) {
      typed.push(m[2]);
      return m[1];
    }
    return p;
  });
  return { folded, typed: typed.slice(0, 40).map((v) => (v.length > 200 ? `${v.slice(0, 197)}…` : v)) };
}

/** A ranking ("A > B > C"): how often each option came first, plus its average position. */
function rankingFigures(id: string, name: string, values: string[]): ColumnFigures {
  const pos = new Map<string, { sum: number; n: number; first: number }>();
  for (const v of values) {
    v.split(" > ")
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((opt, i) => {
        const a = pos.get(opt) ?? { sum: 0, n: 0, first: 0 };
        a.sum += i + 1;
        a.n++;
        if (i === 0) a.first++;
        pos.set(opt, a);
      });
  }
  const rows = [...pos.entries()]
    .map(([label, a]) => ({ label, avg: round(a.sum / a.n, 2), first: a.first }))
    .sort((a, b) => a.avg - b.avg);
  return {
    id,
    name,
    kind: "choice",
    answered: values.length,
    counts: rows.map((r) => ({ label: r.label, count: r.first, pct: round((r.first / values.length) * 100) })),
    note: `Ranking question: bars show how often each option was ranked first, best average position at the top (${rows
      .map((r) => `${r.label} ${r.avg}`)
      .join(", ")}).`,
  };
}

function figuresFor(id: string, name: string, values: string[], forceText = false, hint?: ColumnHint): ColumnFigures {
  // Our export writes a ranking as "A > B > C".
  const ranking = hint ? hint.type === "ranking" : values.filter((v) => v.includes(" > ")).length >= values.length * 0.5;
  // Long option names can make a ranking or multi-select look like free text
  // to the guess; the "A > B" / "A; B" shape wins over that guess.
  if (ranking && hint?.type !== "text") return rankingFigures(id, name, values);
  // A rating's "Not applicable" isn't a point on the scale.
  if (hint?.naLabel && hint.type === "number") values = values.filter((v) => v !== hint.naLabel);
  if (values.length === 0) return { id, name, kind: hint?.type === "text" ? "text" : "choice", answered: 0, counts: [] };
  const answered = values.length;
  const nums = values.map((v) => Number(v.replace(/[£$,%]/g, ""))).filter((n) => Number.isFinite(n));
  const numeric = hint ? hint.type === "number" && nums.length > 0 : nums.length >= answered * 0.9;
  if (!forceText && numeric) {
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const distinct = new Set(sorted);
    const mean = sorted.reduce((s, n) => s + n, 0) / sorted.length;
    const sd = sorted.length > 1 ? Math.sqrt(sorted.reduce((s, n) => s + (n - mean) ** 2, 0) / (sorted.length - 1)) : 0;
    return {
      id,
      name,
      kind: "number",
      answered: sorted.length,
      mean: round(mean, 2),
      sd: round(sd, 3),
      median: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      ...(hint?.scaleMax ? { scale_max: hint.scaleMax } : {}),
      // A rating scale: show the spread too.
      counts:
        distinct.size <= 11
          ? tally(nums.map(String), sorted.length).sort((a, b) => Number(a.label) - Number(b.label))
          : undefined,
    };
  }

  // Multiple choice from our export joins picks with "; ". The survey says
  // which questions those are; without that, a column counts as multi-select
  // when a few answers (not one in five) hold several picks.
  const withSeveral = values.filter((v) => v.includes("; ")).length;
  const multi = hint ? hint.type === "multi" : withSeveral >= Math.max(2, answered * 0.05);
  const raw = multi ? values.flatMap((v) => v.split("; ").map((p) => p.trim()).filter(Boolean)) : values;
  const { folded: parts, typed } = foldOther(raw, hint?.otherLabel);
  const distinct = new Set(parts).size;
  const isChoice = hint ? hint.type === "choice" || hint.type === "multi" : distinct <= Math.max(15, answered * 0.3) && distinct <= 40;
  if ((!forceText || (multi && !hint)) && isChoice) {
    return {
      id,
      name,
      kind: multi ? "multi" : "choice",
      answered,
      counts: tally(parts, answered).slice(0, hint ? 40 : 20),
      ...(typed.length ? { samples: typed } : {}),
    };
  }

  // Free text: a spread-out sample, each answer clipped.
  const step = Math.max(1, Math.floor(values.length / 40));
  const samples = values.filter((_, i) => i % step === 0).slice(0, 40).map((v) => (v.length > 300 ? `${v.slice(0, 297)}…` : v));
  return { id, name, kind: "text", answered, samples };
}
