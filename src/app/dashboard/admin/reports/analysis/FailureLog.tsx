import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";

interface FailureRow {
  id: string;
  source: "report" | "analysis" | "submission";
  label: string;
  template_id: string | null;
  report_id: string | null;
  message: string;
  failures: number;
  first_at: string;
  last_at: string;
  next_retry_at: string | null;
  resolved_at: string | null;
  gave_up_at: string | null;
  survey_templates: { title: string } | null;
}

function outcome(f: FailureRow): string {
  if (f.resolved_at) return `Recovered ${formatDateTime(f.resolved_at)}`;
  if (f.gave_up_at) return "Stopped trying — retry it by hand";
  if (f.next_retry_at) return `Next try from ${formatDateTime(f.next_retry_at)}`;
  return f.source === "submission" ? "Not saved since" : "Waiting";
}

/** What failed in surveys and reports, and whether it recovered (0146). */
export async function FailureLog() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("survey_failures")
    .select("*, survey_templates(title)")
    .order("last_at", { ascending: false })
    .limit(20);
  if (error) return null;
  const rows = (data ?? []) as unknown as FailureRow[];
  return (
    <section id="failures" className="scroll-mt-24">
      <h2 className="mb-1 font-display text-lg font-semibold">Failures and retries</h2>
      <p className="mb-3 text-sm text-[var(--color-ink-soft)]">
        Reports that fail are tried again automatically until the service is back, for up to 14 days.
      </p>
      {rows.length === 0 ? (
        <p className="card p-5 text-sm text-[var(--color-ink-soft)]">Nothing has failed.</p>
      ) : (
        <ul className="card divide-y divide-black/5">
          {rows.map((f) => {
            const href = f.report_id
              ? `/dashboard/admin/reports/analysis/${f.report_id}`
              : f.template_id
                ? `/dashboard/admin/surveys/${f.template_id}/results`
                : null;
            const label = f.source === "submission" && f.survey_templates ? `${f.label}: ${f.survey_templates.title}` : f.label;
            return (
              <li key={f.id} className="px-5 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {href ? (
                    <Link href={href} className="font-semibold underline">
                      {label}
                    </Link>
                  ) : (
                    <span className="font-semibold">{label}</span>
                  )}
                  <span className="text-xs">{outcome(f)}</span>
                </div>
                <p className="mt-1 break-words text-xs text-[var(--color-ink-soft)]">{f.message}</p>
                <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                  Failed {f.failures === 1 ? "once" : `${f.failures} times`} · first {formatDateTime(f.first_at)}
                  {f.failures > 1 ? ` · last ${formatDateTime(f.last_at)}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
