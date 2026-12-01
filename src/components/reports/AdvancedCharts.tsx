import type { ComparisonItem, ReportMeasurement } from "@/lib/analysis/campaign-report";
import {
  meanChange,
  proportionChange,
  SIGNIFICANCE_LABEL,
  type CrossTab,
  type NetScore,
  type ResponseDay,
  type Significance,
} from "@/lib/analysis/advanced";
import { formatDate } from "@/lib/format";

/**
 * The report's richer charts (client, 1 Dec): funnel, response timeline,
 * before/after bars with a significance test, net scores and group
 * differences. Plain HTML/CSS like FigureChart, so the PDF prints exactly
 * what the screen shows; colours come from the theme tokens so they read in
 * the dark dashboard and on paper.
 */

const exact = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as const;
const BEFORE = "color-mix(in srgb, var(--color-ink-soft) 45%, transparent)";
const AFTER = "var(--color-brand)";
const LOW = "var(--color-accent)";
const MID = "color-mix(in srgb, var(--color-ink-soft) 35%, transparent)";
const HIGH = "var(--color-olive-deep)";
const num = (n: number) => n.toLocaleString("en-GB");

function Bar({ pct, color, height = "h-3" }: { pct: number; color: string; height?: string }) {
  return (
    <span className={`block ${height} rounded-full bg-[var(--color-mist)]`}>
      <span className={`block ${height} rounded-full`} style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color, ...exact }} />
    </span>
  );
}

/* ---------- funnel ---------- */

export function FunnelChart({ m }: { m: ReportMeasurement }) {
  const all: [string, number | null][] = [
    ["Registered", m.registered],
    ["Verified attendance", m.checked_in],
    ["Completed surveys", m.surveys_completed],
    ["Discount codes issued", m.codes_issued],
    // No "redeemed" step: redemption happens on third-party ticketing apps,
    // so the platform has no real figure for it.
  ];
  const steps = all.filter((s): s is [string, number] => s[1] != null);
  if (steps.length < 2) return null;
  const base = Math.max(...steps.map(([, v]) => v), 1);
  return (
    <figure className="print-avoid-break mt-5" data-testid="report-funnel">
      <figcaption className="text-sm font-semibold">Participant journey</figcaption>
      <p className="text-xs text-[var(--color-ink-soft)]">
        From registration to discount code{m.registered ? ", as a share of everyone registered" : ""}.
      </p>
      <ul className="mt-3 space-y-2">
        {steps.map(([label, v]) => (
          <li key={label} className="grid grid-cols-[minmax(0,9.5rem)_1fr_6.5rem] items-center gap-3 text-xs">
            <span>{label}</span>
            <Bar pct={(v / base) * 100} color={AFTER} height="h-4" />
            <span className="text-right tabular-nums">
              <strong>{num(v)}</strong>
              {m.registered ? <span className="text-[var(--color-ink-soft)]"> · {Math.round((v / m.registered) * 100)}%</span> : null}
            </span>
          </li>
        ))}
      </ul>
      {m.participant_target ? (
        <div className="mt-4 text-xs">
          <div className="flex justify-between">
            <span>Package target: {num(m.participant_target)} completed surveys</span>
            <span className="tabular-nums font-semibold">{m.target_reached_pct ?? 0}% reached</span>
          </div>
          <div className="mt-1.5">
            <Bar pct={m.target_reached_pct ?? 0} color={(m.target_reached_pct ?? 0) >= 100 ? HIGH : AFTER} />
          </div>
        </div>
      ) : null}
    </figure>
  );
}

/* ---------- timeline ---------- */

export function ResponseTimeline({ days }: { days: ResponseDay[] }) {
  if (days.length < 2) return null;
  const max = Math.max(...days.map((d) => d.count), 1);
  const total = days.reduce((s, d) => s + d.count, 0);
  const peak = days.reduce((a, b) => (b.count > a.count ? b : a));
  const day = (d: string) => formatDate(`${d}T12:00:00Z`);
  return (
    <section className="card print-avoid-break p-6" data-testid="report-timeline">
      <h2 className="text-lg font-semibold">When people responded</h2>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        {num(total)} passed responses over {days.length} days · busiest day {day(peak.date)} ({num(peak.count)}).
      </p>
      <div className="mt-4 flex h-32 items-end gap-[2px]" role="img" aria-label="Responses per day">
        {days.map((d) => (
          <span
            key={d.date}
            title={`${day(d.date)}: ${d.count}`}
            className="flex-1 rounded-t-sm"
            style={{
              height: `${d.count ? Math.max(4, (d.count / max) * 100) : 1}%`,
              background: d.count ? AFTER : MID,
              ...exact,
            }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-[var(--color-ink-soft)]">
        <span>{day(days[0].date)}</span>
        <span>{day(days[days.length - 1].date)}</span>
      </div>
    </section>
  );
}

/* ---------- before / after ---------- */

function SigChip({ s }: { s: Significance | null }) {
  if (!s) return null;
  const tone =
    s === "significant"
      ? "bg-[var(--color-sage)] text-[var(--color-olive-deep)]"
      : "bg-[var(--color-mist)] text-[var(--color-ink-soft)]";
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${tone}`}>{SIGNIFICANCE_LABEL[s]}</span>;
}

export function ComparisonChart({ item }: { item: ComparisonItem }) {
  const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`;
  if (item.kind === "number") {
    const top = Math.max(item.pre_mean ?? 0, item.post_mean ?? 0, 1);
    const scale = top <= 5 ? 5 : top <= 7 ? 7 : top <= 10 ? 10 : top;
    const diff = Math.round(((item.post_mean ?? 0) - (item.pre_mean ?? 0)) * 100) / 100;
    return (
      <div className="mt-2 space-y-1.5 text-xs">
        {(
          [
            ["Before", item.pre_mean, BEFORE],
            ["After", item.post_mean, AFTER],
          ] as const
        ).map(([label, v, color]) => (
          <div key={label} className="grid grid-cols-[3.5rem_1fr_3rem] items-center gap-2">
            <span className="text-[var(--color-ink-soft)]">{label}</span>
            <Bar pct={((v ?? 0) / scale) * 100} color={color} />
            <span className="text-right font-semibold tabular-nums">{v ?? "—"}</span>
          </div>
        ))}
        <p className="flex items-center gap-2 text-[var(--color-ink-soft)]">
          Average change {signed(diff)} <SigChip s={meanChange(item)} />
        </p>
      </div>
    );
  }
  return (
    <ul className="mt-2 space-y-2.5">
      {(item.rows ?? []).map((r) => (
        <li key={r.label} className="text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate" title={r.label}>
              {r.label}
            </span>
            <span className="flex items-center gap-2 tabular-nums">
              <span className={r.change_pp > 0 ? "text-[var(--color-olive-deep)]" : r.change_pp < 0 ? "text-[var(--color-accent)]" : ""}>
                {signed(r.change_pp)} pts
              </span>
              <SigChip s={proportionChange(r.pre_pct, item.pre_answered, r.post_pct, item.post_answered)} />
            </span>
          </div>
          <div className="mt-1 grid grid-cols-[1fr_3rem] items-center gap-x-2 gap-y-1">
            <Bar pct={r.pre_pct} color={BEFORE} height="h-2" />
            <span className="text-right tabular-nums text-[var(--color-ink-soft)]">{r.pre_pct}%</span>
            <Bar pct={r.post_pct} color={AFTER} height="h-2" />
            <span className="text-right font-semibold tabular-nums">{r.post_pct}%</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ComparisonLegend() {
  return (
    <p className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-ink-soft)]">
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-2 w-5 rounded-full" style={{ background: BEFORE, ...exact }} /> Before the event
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-2 w-5 rounded-full" style={{ background: AFTER, ...exact }} /> After the event
      </span>
    </p>
  );
}

/* ---------- net scores ---------- */

export function NetScores({ scores }: { scores: NetScore[] }) {
  if (scores.length === 0) return null;
  return (
    <section className="card space-y-4 p-6" data-testid="report-net-scores">
      <div>
        <h2 className="text-lg font-semibold">Net scores</h2>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          Each rating question split into negative, neutral and positive answers. The net score is the positive share minus the
          negative share (−100 to +100); for “would you recommend” on 0–10 it is the Net Promoter Score.
        </p>
      </div>
      {scores.map((s) => (
        <div key={s.column} className="print-avoid-break">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-sm font-semibold">{s.question}</h3>
            <span className="text-right">
              <span className="block text-xl font-semibold tabular-nums">
                {s.net > 0 ? "+" : ""}
                {s.net}
              </span>
              <span className="block text-[10px] uppercase tracking-wide text-[var(--color-ink-soft)]">
                {s.kind === "nps" ? "NPS" : "net score"}
              </span>
            </span>
          </div>
          <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-[var(--color-mist)]">
            {(
              [
                [s.low_pct, LOW],
                [s.mid_pct, MID],
                [s.high_pct, HIGH],
              ] as const
            ).map(([p, color], i) => (p > 0 ? <span key={i} style={{ width: `${p}%`, background: color, ...exact }} /> : null))}
          </div>
          <div className="mt-1 flex flex-wrap justify-between gap-2 text-[11px] text-[var(--color-ink-soft)]">
            <span>
              <span style={{ color: LOW }}>■</span> {s.bands.low}: {s.low_pct}%
            </span>
            <span>■ {s.bands.mid}: {s.mid_pct}%</span>
            <span>
              <span style={{ color: HIGH }}>■</span> {s.bands.high}: {s.high_pct}%
            </span>
            <span>{num(s.answered)} answered</span>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ---------- group differences ---------- */

export function CrossTabs({ tabs }: { tabs: CrossTab[] }) {
  if (tabs.length === 0) return null;
  return (
    <section className="card space-y-4 p-6" data-testid="report-crosstabs">
      <div>
        <h2 className="text-lg font-semibold">Differences between groups</h2>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          The questions where answers differed most between audience groups. Groups of fewer than 5 people are hidden so nobody
          can be identified. These show who answered differently, not why.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {tabs.map((t) => (
          <figure key={`${t.column}-${t.by}`} className="print-avoid-break rounded-2xl border border-black/10 bg-white p-4">
            <figcaption className="text-sm font-semibold">{t.question}</figcaption>
            <p className="text-xs text-[var(--color-ink-soft)]">
              By {t.by.toLowerCase()} ·{" "}
              {t.measure === "mean" ? `average rating out of ${t.scale_max}` : `% who answered “${t.answer}”`} · shown groups together{" "}
              {t.measure === "mean" ? t.overall : `${t.overall}%`}
            </p>
            <ul className="mt-3 space-y-1.5">
              {t.groups.map((g) => (
                <li key={g.label} className="grid grid-cols-[minmax(0,7rem)_1fr_4.5rem] items-center gap-2 text-xs">
                  <span className="truncate" title={g.label}>
                    {g.label}
                  </span>
                  {g.masked || g.value == null ? (
                    <span className="text-[var(--color-ink-soft)]">fewer than 5 people</span>
                  ) : (
                    <Bar pct={t.measure === "mean" ? (g.value / (t.scale_max ?? 10)) * 100 : g.value} color={AFTER} />
                  )}
                  <span className="text-right tabular-nums">
                    {g.masked || g.value == null ? (
                      "<5"
                    ) : (
                      <>
                        {t.measure === "mean" ? g.value : `${g.value}%`} <span className="text-[var(--color-ink-soft)]">({g.n})</span>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </figure>
        ))}
      </div>
    </section>
  );
}
