import type { ColumnFigures } from "@/lib/analysis/figures";
import { takeaway, type Breakdown } from "@/lib/analysis/breakdowns";

/**
 * Pie charts and split charts for survey reports. Plain SVG/CSS with fixed
 * colours, so the screen, the printed PDF and the brand's copy look the same.
 */

const COLOURS = ["#e8663c", "#1f9e8f", "#8b6fd1", "#d9a521", "#d9547a", "#6b8e23", "#8a8f98"];
const colour = (i: number) => COLOURS[i % COLOURS.length];
const exact = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as const;

/** A pie only reads well for one choice among a few options, none hidden. */
export function pieSuits(c: ColumnFigures): boolean {
  const n = c.counts?.length ?? 0;
  return c.kind === "choice" && !c.note && n >= 2 && n <= 6 && !c.counts!.some((r) => r.masked);
}

export function PieChart({ column }: { column: ColumnFigures }) {
  const slices = column.counts ?? [];
  const total = slices.reduce((s, r) => s + r.count, 0);
  if (!total) return null;
  let from = 0;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-4" data-testid="pie-chart">
      <svg viewBox="0 0 42 42" className="h-32 w-32 shrink-0" role="img" aria-label={`Pie chart: ${column.name}`} style={exact}>
        {slices.map((r, i) => {
          const share = (r.count / total) * 100;
          const offset = 25 - from;
          from += share;
          return (
            <circle
              key={r.label}
              cx="21"
              cy="21"
              r="15.9155"
              fill="none"
              stroke={colour(i)}
              strokeWidth="9"
              strokeDasharray={`${share} ${100 - share}`}
              strokeDashoffset={offset}
            />
          );
        })}
      </svg>
      <ul className="min-w-[9rem] flex-1 space-y-1 text-xs">
        {slices.map((r, i) => (
          <li key={r.label} className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colour(i), ...exact }} />
            <span className="flex-1">{r.label}</span>
            <span className="tabular-nums">
              {r.pct}% <span className="text-[var(--color-ink-soft)]">({r.count})</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BreakdownChart({ b }: { b: Breakdown }) {
  const shown = b.groups.filter((g) => !g.masked);
  const hidden = b.groups.filter((g) => g.masked);
  const small = shown.some((g) => g.n < 10);
  return (
    <figure className="print-avoid-break rounded-2xl border border-black/10 bg-white p-4" data-testid="breakdown">
      <figcaption className="text-sm font-semibold text-[var(--color-ink)]">{b.question}</figcaption>
      <p className="text-xs text-[var(--color-ink-soft)]">
        Split by: {b.byName}
        {b.measure === "mean" ? ` · average rating out of ${b.scale_max}` : ""}
        {b.measure === "multi" ? " · several answers allowed" : ""}
        {small ? " · small groups, early sign only" : ""}
      </p>

      {b.measure === "share" && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
          {b.answers.map((a, i) => (
            <li key={a} className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: colour(i), ...exact }} />
              {a}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 space-y-3">
        {shown.map((g) => (
          <div key={g.label} className="text-xs">
            <p className="mb-1">
              <span className="font-semibold">{g.label}</span>{" "}
              <span className="text-[var(--color-ink-soft)]">({g.n} people)</span>
            </p>
            {b.measure === "share" && (
              <div className="flex h-5 overflow-hidden rounded-md bg-[var(--color-mist)]">
                {g.pcts.map((p, i) =>
                  p > 0 ? (
                    <span
                      key={b.answers[i]}
                      title={`${b.answers[i]}: ${p}%`}
                      className="flex items-center justify-center text-[10px] font-semibold text-white"
                      style={{ width: `${p}%`, background: colour(i), ...exact }}
                    >
                      {p >= 14 ? `${Math.round(p)}%` : ""}
                    </span>
                  ) : null,
                )}
              </div>
            )}
            {b.measure === "mean" && (
              <div className="flex items-center gap-2">
                <span className="h-3 flex-1 rounded-full bg-[var(--color-mist)]">
                  <span
                    className="block h-3 rounded-full"
                    style={{ width: `${((g.mean ?? 0) / (b.scale_max || 1)) * 100}%`, background: colour(1), ...exact }}
                  />
                </span>
                <span className="w-10 text-right tabular-nums">{g.mean}</span>
              </div>
            )}
            {b.measure === "multi" &&
              b.answers.map((a, i) => (
                <div key={a} className="grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-2 py-0.5">
                  <span className="truncate" title={a}>
                    {a}
                  </span>
                  <span className="h-2.5 rounded-full bg-[var(--color-mist)]">
                    <span className="block h-2.5 rounded-full" style={{ width: `${g.pcts[i]}%`, background: colour(i), ...exact }} />
                  </span>
                  <span className="text-right tabular-nums">{g.pcts[i]}%</span>
                </div>
              ))}
          </div>
        ))}
      </div>
      <p className="mt-3 border-t border-black/5 pt-2 text-xs font-medium">{takeaway(b)}</p>
      {hidden.length > 0 && (
        <p className="mt-2 text-[11px] text-[var(--color-ink-soft)]">
          Not shown (too few people): {hidden.map((g) => g.label).join(", ")}.
        </p>
      )}
    </figure>
  );
}
