import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { BrandReport } from "@/lib/brand-reports";

/** Published reports as rows: title, size, date, read and Word download. */
export function BrandReportList({
  reports,
  note,
}: {
  reports: BrandReport[];
  /** Extra detail per row, e.g. the campaign's name. */
  note?: (r: BrandReport) => string | undefined;
}) {
  return (
    <ul className="space-y-2">
      {reports.map((r) => {
        const extra = note?.(r);
        const base = `/dashboard/campaigns/live/${r.campaign_id}/reports/${r.id}`;
        return (
          <li
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 px-4 py-3 text-sm"
          >
            <span className="min-w-0">
              <span className="font-semibold">{r.title}</span>
              <span className="text-[var(--color-ink-soft)]">
                {extra ? ` · ${extra}` : ""} · {r.row_count} responses · published {formatDate(r.shared_at)}
              </span>
            </span>
            <span className="flex flex-wrap gap-2">
              <Link href={base} className="btn btn-primary text-xs">
                Read report
              </Link>
              <a href={`${base}/docx`} className="btn btn-ghost text-xs">
                Word
              </a>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
