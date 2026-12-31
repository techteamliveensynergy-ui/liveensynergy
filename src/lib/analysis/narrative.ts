import "server-only";
import type { AnalysisFigures } from "./figures";

/**
 * AI survey analysis playground (14 Oct standup) — the words half. Sends the
 * figures from figures.ts (never the raw file) plus the campaign's context to
 * OpenAI and gets back a structured report: headline, sections, which of OUR
 * figures to chart, recommendations. Plain fetch to the Responses API — no SDK
 * dependency for one call.
 *
 * Needs OPENAI_API_KEY (server-only). OPENAI_MODEL overrides the model.
 */

export const DEFAULT_ANALYSIS_MODEL = "gpt-6.2-sol";

export function analysisModel(): string {
  return process.env.OPENAI_MODEL?.trim() || DEFAULT_ANALYSIS_MODEL;
}

export function isAnalysisConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY?.trim();
}

export interface AnalysisContext {
  campaign: string | null;
  brand: string | null;
  event: string | null;
  eventDate: string | null;
  audience: string | null;
  objectives: string | null;
  instructions: string | null;
}

export interface ReportSection {
  heading: string;
  /** Paragraphs, separated by blank lines. */
  body: string;
  /** Column ids from the figures ("c3") to chart under this section. */
  charts: string[];
  /** Breakdown ids ("x4") to show under this section. */
  crosstabs?: string[];
}

export interface AnalysisNarrative {
  headline: string;
  summary: string;
  sections: ReportSection[];
  /** What the analysis adds up to. Absent on reports made before 24 Dec 2026. */
  conclusions?: string[];
  recommendations: string[];
  caveats: string[];
}

/** The playground's own system prompt. Lives here, server-side — the page
 *  only adds optional extra instructions on top. */
const SYSTEM_PROMPT = `You are the insights analyst for Live En Synergy, a UK platform where brands partner with live events (gigs, festivals, conferences) and the audience answers short pre- and post-event surveys in return for discount codes.

You write the survey report a brand receives after its partnered event. Write for a marketing manager: plain British English, short paragraphs, concrete, no jargon, no hype.

Rules:
- Use ONLY the figures provided. Never invent a number, a percentage or a respondent quote. When you quote a figure, use it exactly as given.
- Quotes may come only from the "samples" of written answers, word for word, and must stay anonymous.
- Say how many people answered when a finding rests on a small number (under 30), and treat it as indicative.
- Connect findings to the brand's partnership: awareness, perception, purchase intent, fit between the brand and the event's audience.
- Each section may chart up to three columns by their id (e.g. "c3"), choosing the ones that best support its point. Only use ids that exist. Chart each column at most ONCE in the whole report — a section that refers back to a figure already charted should give no chart for it.
- Cross-question and demographic analysis: "breakdowns" are answers split by who answered or by another answer, each with an id (e.g. "x4"). Include a section on the differences that matter, saying what differs between which groups, and list up to three breakdown ids in that section's crosstabs. Use only listed ids, each once. Differences are associations, not causes. Each breakdown's "evidence" says how far to trust it: "clear" is likely a real difference; "could_be_chance" and "too_few" are not established, so describe them as early signs in this group of people, never as a finding about the audience.
- Always give the analysis our team asked for, however few people answered. If they ask for cross-question or demographic analysis, include that section using the breakdowns provided and say plainly how many people it rests on. Never refuse it, or say it can't be done, because the sample is small. Only when no breakdown at all covers what they asked, say so in one sentence and give the closest analysis the figures do support.
- Privacy, because the brand may read this: never give the count, percentage or average of any group with fewer than 5 people (age, gender, country, income, or people who gave a particular answer), including in "breakdowns" and "heatmaps". Say "a small number" and describe the direction in words (for example "the younger respondents leaned towards"). Never describe a group marked "masked", or anything that points to one person.
- "drivers" are correlations between each rating and the recommend/purchase question, and "heatmaps" are average ratings by group. Both are drawn on the page automatically; use them as associations, never causes. A driver with "clear": false has not been shown to matter: mention it only as something to check with more responses, and never base a recommendation on it alone.
- Go beyond one question at a time: connect findings across questions (who the likely buyers are, what they have in common, where age and gender together matter — "combined" breakdowns), then draw conclusions.
- conclusions: 3 to 6 short statements of what the whole analysis adds up to for the brand, each resting on named figures, saying how confident to be given the numbers behind it.
- The page draws a pie chart for any charted single-choice question with up to six options, and bars for the rest. So when asked for pie charts, chart the single-choice and demographic columns.
- "Extra instructions from our team" take priority over the defaults here for what to focus on, what to leave out, the sections, their headings, order and length. They never override using only the figures provided. If they ask for something the figures can't show, say so in caveats.
- 3 to 8 sections. 3 to 6 recommendations, each one sentence, actionable for the brand's next partnership.
- caveats: data limitations worth stating (sample size, skipped questions, self-selection). Empty if none matter.`;

function userPrompt(ctx: AnalysisContext, figures: AnalysisFigures): string {
  const context = [
    ctx.brand && `Brand: ${ctx.brand}`,
    ctx.campaign && `Campaign: ${ctx.campaign}`,
    ctx.event && `Event: ${ctx.event}${ctx.eventDate ? ` (${ctx.eventDate})` : ""}`,
    ctx.audience && `Event audience: ${ctx.audience}`,
    ctx.objectives && `Brand's objectives: ${ctx.objectives}`,
  ]
    .filter(Boolean)
    .join("\n");
  return [
    "## Context",
    context || "No campaign selected — analyse the survey on its own terms.",
    ctx.instructions ? `\n## Extra instructions from our team\n${ctx.instructions}` : "",
    `\n## Survey figures (${figures.rows} responses)`,
    "Each column: id, question, kind, how many answered, then counts/percentages, averages, or sample written answers.",
    JSON.stringify(figures.columns),
    figures.breakdowns?.length ? "\n## Breakdowns (computed): answers split by group" : "",
    figures.breakdowns?.length ? JSON.stringify(figures.breakdowns) : "",
    figures.drivers || figures.heatmaps?.length ? "\n## Drivers and heatmaps (computed)" : "",
    figures.drivers || figures.heatmaps?.length ? JSON.stringify({ drivers: figures.drivers, heatmaps: figures.heatmaps }) : "",
  ].join("\n");
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "summary", "sections", "conclusions", "recommendations", "caveats"],
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    sections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["heading", "body", "charts", "crosstabs"],
        properties: {
          heading: { type: "string" },
          body: { type: "string" },
          charts: { type: "array", items: { type: "string" } },
          crosstabs: { type: "array", items: { type: "string" } },
        },
      },
    },
    conclusions: { type: "array", items: { type: "string" } },
    recommendations: { type: "array", items: { type: "string" } },
    caveats: { type: "array", items: { type: "string" } },
  },
} as const;

export class AnalysisError extends Error {
  /** OpenAI itself was unavailable (down, over quota, key or model refused),
   *  so the same request can work later — keep retrying (0146). */
  readonly service: boolean;
  readonly timedOut: boolean;
  constructor(message: string, { service = false, timedOut = false } = {}) {
    super(message);
    this.service = service;
    this.timedOut = timedOut;
  }
}

/** Refusals about the service or our account with it, not about this report. */
function isServiceFailure(status: number, code: string | undefined, message: string): boolean {
  if ([401, 403, 404, 408, 409, 429].includes(status) || status >= 500) return true;
  return code === "model_not_found" || /model.*(deprecated|does not exist)/i.test(message);
}

/**
 * One structured call to the OpenAI Responses API: a system + user prompt in,
 * JSON matching `schema` out. Shared by the playground report and the
 * automatic Campaign Performance Report (0127).
 */
export async function requestStructured<T>(
  system: string,
  user: string,
  name: string,
  schema: Record<string, unknown>,
): Promise<T> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new AnalysisError("OpenAI isn't set up yet (OPENAI_API_KEY).");

  const unreachable = (err: unknown) => {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return new AnalysisError(timedOut ? "OpenAI took too long to answer." : "OpenAI couldn't be reached.", {
      service: true,
      timedOut,
    });
  };
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: analysisModel(),
      // Don't keep the request on OpenAI's side for later retrieval.
      store: false,
      input: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      text: { format: { type: "json_schema", name, schema, strict: true } },
    }),
    signal: AbortSignal.timeout(240_000),
  }).catch((err) => {
    throw unreachable(err);
  });

  const body = (await res.json().catch((err) => {
    // The time limit covers reading the answer too.
    if (err instanceof Error && err.name === "TimeoutError") throw unreachable(err);
    return null;
  })) as {
    error?: { message?: string; code?: string };
    output_text?: string;
    output?: { type: string; content?: { type: string; text?: string; refusal?: string }[] }[];
  } | null;
  if (!res.ok) {
    const message = body?.error?.message ?? `request failed (${res.status})`;
    throw new AnalysisError(`OpenAI: ${message}`, { service: isServiceFailure(res.status, body?.error?.code, message) });
  }

  const parts = (body?.output ?? []).flatMap((o) => (o.type === "message" ? o.content ?? [] : []));
  const refusal = parts.find((p) => p.type === "refusal")?.refusal;
  if (refusal) throw new AnalysisError(`OpenAI declined: ${refusal}`);
  const text = body?.output_text ?? parts.find((p) => p.type === "output_text")?.text;
  if (!text) throw new AnalysisError("OpenAI returned no report.");

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AnalysisError("OpenAI's report couldn't be read.");
  }
}

export async function writeNarrative(ctx: AnalysisContext, figures: AnalysisFigures): Promise<AnalysisNarrative> {
  const parsed = await requestStructured<AnalysisNarrative>(
    SYSTEM_PROMPT,
    userPrompt(ctx, figures),
    "survey_report",
    SCHEMA as unknown as Record<string, unknown>,
  );
  // Charts may only point at figures we computed.
  const ids = new Set(figures.columns.map((c) => c.id));
  const splits = new Set((figures.breakdowns ?? []).map((b) => b.id));
  parsed.sections = uniqueCharts(
    parsed.sections.map((s) => ({
      ...s,
      charts: s.charts.filter((c) => ids.has(c)).slice(0, 3),
      crosstabs: (s.crosstabs ?? []).filter((x) => splits.has(x)).slice(0, 3),
    })),
  );
  return parsed;
}

/**
 * Each chart once per report, under the first section that uses it (QA 8 Nov:
 * the same charts repeated section after section). Applied when the report is
 * written and again when it is shown, so reports saved before this read the
 * same way.
 */
export function uniqueCharts(sections: ReportSection[]): ReportSection[] {
  const seen = new Set<string>();
  return sections.map((s) => ({
    ...s,
    charts: (s.charts ?? []).filter((c) => {
      if (seen.has(c)) return false;
      seen.add(c);
      return true;
    }),
  }));
}
