import type { AnalysisFigures } from "@/lib/analysis/figures";
import { ratingRanking, type DriverAnalysis, type Heatmap } from "@/lib/analysis/insights";

/** Ratings ranking, drivers and heatmaps. Plain SVG/CSS so they print as shown. */

const exact = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as const;
const TEAL = "#1f9e8f";
const CORAL = "#e8663c";

function RatingRanking({ figures }: { figures: AnalysisFigures }) {
  const items = ratingRanking(figures);
  if (items.length < 3) return null;
  return (
    <section className="card print-avoid-break p-6" data-testid="rating-ranking">
      <h2 className="text-lg font-semibold">Ratings, strongest to weakest</h2>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">Average of each rating question, drawn as a share of its scale.</p>
      <ul className="mt-3 space-y-1.5 text-xs">
        {items.map((r, i) => (
          <li key={`${r.question}-${i}`} className="grid grid-cols-[minmax(0,14rem)_1fr_4.5rem] items-center gap-2">
            <span className="truncate" title={r.question}>
              {r.question}
            </span>
            <span className="h-3 rounded-full bg-[var(--color-mist)]">
              <span className="block h-3 rounded-full" style={{ width: `${r.score}%`, background: TEAL, ...exact }} />
            </span>
            <span className="text-right tabular-nums">
              {r.mean} / {r.scale_max}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Across: how well it was rated. Up: how closely it moves with the outcome. */
function Drivers({ d }: { d: DriverAnalysis }) {
  const xs = d.items.map((i) => i.score);
  const rs = d.items.map((i) => i.r);
  const pad = (lo: number, hi: number, by: number) => [lo - by, hi + by] as const;
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs), 5);
  const [y0, y1] = pad(Math.min(...rs), Math.max(...rs), 0.1);
  const X = (v: number) => 40 + ((v - x0) / (x1 - x0)) * 340;
  const Y = (v: number) => 220 - ((v - y0) / (y1 - y0)) * 200;
  const mid = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length;
  const anyClear = d.items.some((i) => i.clear);
  return (
    <section className="card print-avoid-break p-6" data-testid="drivers">
      <h2 className="text-lg font-semibold">What goes with a higher answer to “{d.outcome}”</h2>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        Each numbered dot is a rating. Higher up moves more closely with the answer; further left was rated lower.
        {anyClear
          ? " A clear link in the top left is where to improve first. This is association, not proof of cause."
          : ` With ${d.answered} people, none of these links stands out from chance yet: treat them as things to check with more responses.`}
      </p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 400 250" className="w-full text-[var(--color-ink)]" role="img" aria-label="Driver chart" style={exact}>
          <line x1={X(mid(xs))} x2={X(mid(xs))} y1="20" y2="220" stroke="#bbb" strokeDasharray="4 4" />
          <line x1="40" x2="380" y1={Y(mid(rs))} y2={Y(mid(rs))} stroke="#bbb" strokeDasharray="4 4" />
          <line x1="40" x2="380" y1="220" y2="220" stroke="currentColor" />
          <line x1="40" x2="40" y1="20" y2="220" stroke="currentColor" />
          {d.items.map((it, i) => (
            <g key={i}>
              <circle cx={X(it.score)} cy={Y(it.r)} r="9" fill={it.clear && it.r > 0 && it.score < mid(xs) ? CORAL : TEAL} opacity={it.clear ? 1 : 0.45} />
              <text x={X(it.score)} y={Y(it.r) + 3.5} textAnchor="middle" fontSize="10" fill="#fff">
                {i + 1}
              </text>
            </g>
          ))}
          <text x="210" y="240" textAnchor="middle" fontSize="11" fill="currentColor">
            Rated higher →
          </text>
          <text x="14" y="120" textAnchor="middle" fontSize="11" fill="currentColor" transform="rotate(-90 14 120)">
            Moves with the answer →
          </text>
        </svg>
        <ol className="space-y-1 text-xs">
          {d.items.map((it, i) => (
            <li key={i} className="flex gap-2">
              <span className="w-5 shrink-0 text-right tabular-nums">{i + 1}.</span>
              <span className="flex-1">{it.question}</span>
              <span className="shrink-0 tabular-nums text-[var(--color-ink-soft)]">
                {it.clear ? "clear link" : "not established"} ({it.r}) · {it.score}%
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function HeatmapTable({ h }: { h: Heatmap }) {
  const all = h.rows.flatMap((r) => r.cells.map((c) => c.score));
  const lo = Math.min(...all);
  const span = Math.max(...all) - lo || 1;
  return (
    <figure className="print-avoid-break overflow-x-auto rounded-2xl border border-black/10 bg-white p-4" data-testid="heatmap">
      <figcaption className="text-sm font-semibold text-[var(--color-ink)]">Average ratings by: {h.byName}</figcaption>
      <table className="mt-2 w-full text-xs">
        <thead>
          <tr>
            <th className="text-left font-semibold">Rating</th>
            {h.groups.map((g) => (
              <th key={g.label} className="px-1 text-center font-semibold">
                {g.label} <span className="font-normal text-[var(--color-ink-soft)]">({g.n})</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {h.rows.map((r, i) => (
            <tr key={i}>
              <td className="py-0.5 pr-2">{r.question}</td>
              {r.cells.map((c, k) => (
                <td key={k} className="p-0.5 text-center tabular-nums">
                  <span
                    className="block rounded px-1 py-1"
                    style={{ background: `rgba(31,158,143,${(0.15 + ((c.score - lo) / span) * 0.55).toFixed(2)})`, ...exact }}
                  >
                    {c.mean}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function InsightsBlock({ figures }: { figures: AnalysisFigures }) {
  return (
    <>
      <RatingRanking figures={figures} />
      {figures.drivers && <Drivers d={figures.drivers} />}
      {(figures.heatmaps?.length ?? 0) > 0 && (
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">Ratings heatmap</h2>
          {figures.heatmaps!.map((h) => (
            <HeatmapTable key={h.byName} h={h} />
          ))}
        </section>
      )}
    </>
  );
}
