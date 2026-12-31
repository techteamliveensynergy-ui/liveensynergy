import "server-only";
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { takeaway, unshownBreakdowns, type Breakdown } from "./breakdowns";
import { ratingRanking } from "./insights";
import type { AnalysisFigures, ColumnFigures } from "./figures";
import type { AnalysisNarrative } from "./narrative";
import { measurementTiles, tidyReportNarrative, type CampaignReportMeta } from "./campaign-report";
import {
  meanChange,
  netScore,
  proportionChange,
  SIGNIFICANCE_HINT,
  SIGNIFICANCE_LABEL,
  type CrossTab,
  type NetScore,
} from "./advanced";

const cell = (text: string, bold = false) =>
  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold })] })] });

/** Cover, Measurement and before/after — the code-computed part (0127). */
function campaignBlocks(meta: CampaignReportMeta): { cover: (Paragraph | Table)[]; measurement: (Paragraph | Table)[] } {
  const cv = meta.cover;
  const cover = (
    [
      ["Brand", cv.brand],
      ["Campaign", cv.campaign && `${cv.campaign}${cv.campaign_reference ? ` (${cv.campaign_reference})` : ""}`],
      ["Event", cv.event && `${cv.event}${cv.event_date ? ` · ${cv.event_date}` : ""}`],
      ["Venue", cv.venue],
      ["Survey", `${cv.survey_title} (${cv.survey_kind === "pre_event" ? "pre-event" : "post-event"})`],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([k, v]) => new Paragraph({ children: [new TextRun({ text: `${k}: `, bold: true }), new TextRun(String(v))] }));

  const measurement: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Measurement")] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: [cell("Measure", true), cell("Result", true), cell("Notes", true)] }),
        ...measurementTiles(meta.measurement).map(
          (t) => new TableRow({ children: [cell(t.label), cell(t.value), cell(t.hint ?? "")] }),
        ),
      ],
    }),
    new Paragraph({ text: "" }),
  ];
  const days = meta.advanced?.timeline ?? [];
  if (days.length > 1) {
    const total = days.reduce((sum, d) => sum + d.count, 0);
    const peak = days.reduce((a, b) => (b.count > a.count ? b : a));
    measurement.push(
      new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun("When people responded")] }),
      new Paragraph({
        children: [new TextRun(`${total} passed responses between ${days[0].date} and ${days[days.length - 1].date}; busiest day ${peak.date} (${peak.count}).`)],
        spacing: { after: 160 },
      }),
    );
  }
  const c = meta.comparison;
  if (c && c.items.length > 0) {
    measurement.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Before and after the event")] }),
      new Paragraph({
        children: [
          new TextRun({
            text: `The same questions in “${c.pre_title}” (${c.pre_responses} responses) and this survey (${c.post_responses} responses). Two groups of respondents, not the same people tracked over time. ${SIGNIFICANCE_HINT}`,
            italics: true,
          }),
        ],
        spacing: { after: 120 },
      }),
    );
    for (const item of c.items) {
      measurement.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(item.question)] }));
      if (item.kind === "number") {
        const sig = meanChange(item);
        measurement.push(
          new Paragraph({
            children: [new TextRun(`Average before ${item.pre_mean} · after ${item.post_mean}${sig ? ` · ${SIGNIFICANCE_LABEL[sig]}` : ""}`)],
          }),
        );
      } else {
        measurement.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [cell("Answer", true), cell("Before", true), cell("After", true), cell("Change", true), cell("Test", true)],
              }),
              ...(item.rows ?? []).map(
                (r) =>
                  new TableRow({
                    children: [
                      cell(r.label),
                      cell(`${r.pre_pct}%`),
                      cell(`${r.post_pct}%`),
                      cell(`${r.change_pp > 0 ? "+" : ""}${r.change_pp} pts`),
                      cell(SIGNIFICANCE_LABEL[proportionChange(r.pre_pct, item.pre_answered, r.post_pct, item.post_answered)]),
                    ],
                  }),
              ),
            ],
          }),
        );
      }
      measurement.push(new Paragraph({ text: "" }));
    }
  }
  return { cover, measurement };
}

/** Net scores and group differences, as tables (mirrors ReportArticle's AdvancedBlock). */
function advancedBlocks(figures: AnalysisFigures, meta: CampaignReportMeta | null): (Paragraph | Table)[] {
  const demo = new Set(meta?.demographic_columns ?? []);
  const scores: NetScore[] =
    meta?.advanced?.scores ??
    figures.columns
      .filter((col) => !demo.has(col.id))
      .map(netScore)
      .filter((x): x is NetScore => x != null);
  const tabs: CrossTab[] = figures.breakdowns ? [] : meta?.advanced?.crosstabs ?? [];
  const out: (Paragraph | Table)[] = [];
  if (scores.length) {
    out.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Net scores")] }),
      new Paragraph({
        children: [
          new TextRun({
            text: "Positive share minus negative share (−100 to +100); for “would you recommend” on 0–10 it is the Net Promoter Score.",
            italics: true,
          }),
        ],
        spacing: { after: 120 },
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [cell("Question", true), cell("Negative", true), cell("Neutral", true), cell("Positive", true), cell("Net", true)],
          }),
          ...scores.map(
            (x) =>
              new TableRow({
                children: [
                  cell(`${x.question} (${x.answered} answered)`),
                  cell(`${x.low_pct}% (${x.bands.low})`),
                  cell(`${x.mid_pct}% (${x.bands.mid})`),
                  cell(`${x.high_pct}% (${x.bands.high})`),
                  cell(`${x.net > 0 ? "+" : ""}${x.net}${x.kind === "nps" ? " NPS" : ""}`),
                ],
              }),
          ),
        ],
      }),
      new Paragraph({ text: "" }),
    );
  }
  if (tabs.length) {
    out.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Differences between groups")] }),
      new Paragraph({
        children: [
          new TextRun({
            text: "Where answers differed most between audience groups. Groups of fewer than 5 people are hidden. These show who answered differently, not why.",
            italics: true,
          }),
        ],
        spacing: { after: 120 },
      }),
    );
    for (const t of tabs) {
      const measure = t.measure === "mean" ? `average rating out of ${t.scale_max}` : `% who answered “${t.answer}”`;
      out.push(
        new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t.question)] }),
        new Paragraph({
          children: [new TextRun({ text: `By ${t.by.toLowerCase()} · ${measure} · shown groups together ${t.measure === "mean" ? t.overall : `${t.overall}%`}`, italics: true })],
          spacing: { after: 80 },
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell(t.by, true), cell("Result", true), cell("People", true)] }),
            ...t.groups.map(
              (g) =>
                new TableRow({
                  children: [
                    cell(g.label),
                    cell(g.masked || g.value == null ? "hidden" : t.measure === "mean" ? String(g.value) : `${g.value}%`),
                    cell(g.masked ? "<5" : String(g.n)),
                  ],
                }),
            ),
          ],
        }),
        new Paragraph({ text: "" }),
      );
    }
  }
  return out;
}

function breakdownBlock(b: Breakdown): (Paragraph | Table)[] {
  const shown = b.groups.filter((g) => !g.masked);
  const hidden = b.groups.filter((g) => g.masked);
  const rows =
    b.measure === "mean"
      ? [
          new TableRow({ children: [cell(b.byName, true), cell(`Average out of ${b.scale_max}`, true), cell("People", true)] }),
          ...shown.map((g) => new TableRow({ children: [cell(g.label), cell(String(g.mean)), cell(String(g.n))] })),
        ]
      : [
          new TableRow({ children: [cell("Answer", true), ...shown.map((g) => cell(`${g.label} (${g.n})`, true))] }),
          ...b.answers.map((a, i) => new TableRow({ children: [cell(a), ...shown.map((g) => cell(`${g.pcts[i]}%`))] })),
        ];
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(b.question)] }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Split by: ${b.byName}${hidden.length ? ` · not shown (too few people): ${hidden.map((g) => g.label).join(", ")}` : ""}`,
          italics: true,
          size: 18,
        }),
      ],
      spacing: { after: 80 },
    }),
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
    new Paragraph({ children: [new TextRun({ text: takeaway(b), italics: true })] }),
    new Paragraph({ text: "" }),
  ];
}

/** Ratings ranking, drivers and heatmaps, as tables (mirrors Insights.tsx). */
function insightBlocks(figures: AnalysisFigures): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const add = (title: string, rows: TableRow[]) =>
    out.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(title)] }),
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
      new Paragraph({ text: "" }),
    );
  const row = (cells: string[], header = false) => new TableRow({ children: cells.map((c) => cell(c, header)) });
  const ranking = ratingRanking(figures);
  if (ranking.length >= 3) {
    add("Ratings, strongest to weakest", [
      row(["Rating", "Average"], true),
      ...ranking.map((r) => row([r.question, `${r.mean} / ${r.scale_max}`])),
    ]);
  }
  if (figures.drivers) {
    add(`What goes with a higher answer to “${figures.drivers.outcome}” (association, not cause)`, [
      row(["Rating", "Correlation", "Evidence", "Score"], true),
      ...figures.drivers.items.map((i) => row([i.question, String(i.r), i.clear ? "Clear link" : "Not established", `${i.score}%`])),
    ]);
  }
  for (const h of figures.heatmaps ?? []) {
    add(`Average ratings by: ${h.byName}`, [
      row(["Rating", ...h.groups.map((g) => `${g.label} (${g.n})`)], true),
      ...h.rows.map((r) => row([r.question, ...r.cells.map((c) => String(c.mean))])),
    ]);
  }
  return out;
}

/** The splits the text didn't already show, as in the web report. */
function remainingBreakdowns(figures: AnalysisFigures, shown: string[]): (Paragraph | Table)[] {
  const splits = unshownBreakdowns(figures, shown);
  if (!splits.length) return [];
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Cross-question and demographic analysis")] }),
    ...splits.flatMap(breakdownBlock),
  ];
}

/**
 * A playground report as a Word document, for editing in Word or — uploaded
 * to Google Drive — in Google Docs. Charts become tables of the same figures
 * (count, %), so nothing in the document depends on an image.
 */

const para = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => new Paragraph({ children: [new TextRun(p)], spacing: { after: 160 } }));

function figureBlock(c: ColumnFigures): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(c.name)] }),
    new Paragraph({
      children: [new TextRun({ text: `${c.answered} answered`, italics: true, size: 18 })],
      spacing: { after: 80 },
    }),
  ];
  if (c.note) out.push(new Paragraph({ children: [new TextRun({ text: c.note, italics: true, size: 18 })], spacing: { after: 80 } }));
  if (c.kind === "number") {
    out.push(
      new Paragraph({
        children: [
          new TextRun(`Average ${c.mean ?? "—"} · median ${c.median ?? "—"} · lowest ${c.min ?? "—"} · highest ${c.max ?? "—"}`),
        ],
        spacing: { after: 80 },
      }),
    );
  }
  if (c.counts?.length) {
    out.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({ children: [cell("Answer", true), cell("Count", true), cell("%", true)] }),
          ...c.counts.map(
            (r) =>
              new TableRow({
                children: [cell(r.label), cell(r.masked ? "<5" : String(r.count)), cell(r.masked ? "" : `${r.pct}%`)],
              }),
          ),
        ],
      }),
    );
  }
  if (c.kind !== "text" && c.samples?.length) {
    out.push(
      new Paragraph({
        children: [new TextRun({ text: `Typed under “Other”: ${c.samples.slice(0, 6).map((x) => `“${x}”`).join(", ")}`, italics: true, size: 18 })],
      }),
    );
  }
  if (c.kind === "text" && c.samples?.length) {
    for (const s of c.samples.slice(0, 6)) {
      out.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: `“${s}”`, italics: true })] }));
    }
  }
  out.push(new Paragraph({ text: "" }));
  return out;
}

export async function reportDocx(report: {
  title: string;
  subtitle: string;
  figures: AnalysisFigures;
  narrative: AnalysisNarrative | null;
}): Promise<Buffer> {
  const byId = new Map(report.figures.columns.map((c) => [c.id, c]));
  const meta = report.figures.report?.format ? report.figures.report : null;
  const n = report.narrative && meta ? tidyReportNarrative(report.narrative) : report.narrative;
  const blocks = meta ? campaignBlocks(meta) : null;
  const children: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(report.title)] }),
    new Paragraph({ children: [new TextRun({ text: report.subtitle, italics: true })], spacing: { after: 120 } }),
    ...(blocks?.cover ?? []),
    new Paragraph({ text: "", spacing: { after: 120 } }),
  ];

  if (n) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(n.headline)] }));
    children.push(...para(n.summary));
    if (blocks) children.push(...blocks.measurement);
    for (const s of n.sections) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(s.heading)] }));
      children.push(...para(s.body));
      for (const id of s.charts) {
        const c = byId.get(id);
        if (c) children.push(...figureBlock(c));
      }
      for (const id of s.crosstabs ?? []) {
        const b = report.figures.breakdowns?.find((x) => x.id === id);
        if (b) children.push(...breakdownBlock(b));
      }
    }
    children.push(...advancedBlocks(report.figures, meta), ...insightBlocks(report.figures));
    children.push(...remainingBreakdowns(report.figures, n.sections.flatMap((s) => s.crosstabs ?? [])));
    if (n.conclusions?.length) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Conclusions")] }));
      for (const r of n.conclusions) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun(r)] }));
    }
    if (n.recommendations.length) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Recommendations")] }));
      for (const r of n.recommendations) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun(r)] }));
    }
    if (n.caveats.length) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("About the data")] }));
      for (const r of n.caveats) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun(r)] }));
    }
  }

  if (!n && blocks) children.push(...blocks.measurement);
  if (!n)
    children.push(...advancedBlocks(report.figures, meta), ...insightBlocks(report.figures), ...remainingBreakdowns(report.figures, []));
  if (!n && blocks) {
    if (meta && meta.notes.length) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("About the data")] }));
      for (const r of meta.notes) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun(r)] }));
    }
  }

  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(n ? "Appendix: all figures" : "Figures")] }),
  );
  for (const c of report.figures.columns) children.push(...figureBlock(c));

  const doc = new Document({
    creator: "Live En Synergy",
    title: report.title,
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}
