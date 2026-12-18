import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { activityCategory, activityLabel, activitySummary, loadCampaignActivity, resolveActor } from "@/lib/campaign-activity";

/**
 * The campaign's audit timeline (0134) on the admin campaign page, oldest
 * first, with the CSV download. Rows marked "reconstructed" were rebuilt from
 * stored data when the log was introduced; steps that were never timed before
 * then (brand/artist agreement, event confirmed) only appear from 0134 on.
 */
export async function CampaignActivityLog({ campaignId }: { campaignId: string }) {
  const supabase = await createClient();
  const { rows, error } = await loadCampaignActivity(supabase, campaignId);

  return (
    <section id="activity" className="card scroll-mt-24 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Activity log</h2>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Every step of this campaign — order form, invoice and payment, each suggested event, fulfilment form and
            surveys — with who did it and when (UK time). For audits; it can&apos;t be edited.
          </p>
        </div>
        {!error && (
          <a href={`/dashboard/admin/campaigns/${campaignId}/activity`} className="btn btn-ghost h-10 px-4 text-sm" download>
            Download CSV
          </a>
        )}
      </div>

      {error ? (
        <p className="mt-4 rounded-lg bg-[var(--color-mist)] p-3 text-sm text-[var(--color-ink-soft)]">
          The activity log isn&apos;t available yet — migration 0134 needs applying.
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--color-ink-soft)]">Nothing recorded yet.</p>
      ) : (
        <div className="mt-4 max-h-[32rem] overflow-auto rounded-lg border border-black/10">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 bg-[var(--color-mist)] text-xs uppercase tracking-wide text-[var(--color-ink-soft)]">
              <tr>
                <th className="px-3 py-2 font-semibold">When (UK)</th>
                <th className="px-3 py-2 font-semibold">What happened</th>
                <th className="px-3 py-2 font-semibold">Details</th>
                <th className="px-3 py-2 font-semibold">Who</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="whitespace-nowrap px-3 py-2 text-[var(--color-ink-soft)]">{formatDateTime(r.occurred_at)}</td>
                  <td className="px-3 py-2">
                    <span className="block text-[11px] uppercase tracking-wide text-[var(--color-ink-soft)]">
                      {activityCategory(r.action)}
                    </span>
                    <span className="font-medium">{activityLabel(r.action)}</span>
                    {r.backfilled && (
                      <span className="ml-2 rounded-full border border-black/10 px-2 py-0.5 text-[10px] text-[var(--color-ink-soft)]">
                        reconstructed
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[var(--color-ink-soft)]">{activitySummary(r) || "—"}</td>
                  <td className="px-3 py-2">{resolveActor(r, rows).label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!error && rows.some((r) => r.backfilled) && (
        <p className="mt-3 text-xs text-[var(--color-ink-soft)]">
          &ldquo;Reconstructed&rdquo; steps happened before the log existed and were rebuilt from what was stored then —
          only the latest send/approval of the order form was kept, when the brand and artist agreed to an event
          wasn&apos;t recorded at all, and some steps kept no person. Where only an admin (or only the brand) could have
          done a step, it shows &ldquo;Admin — name not recorded&rdquo;; otherwise &ldquo;Not recorded&rdquo;.
        </p>
      )}
    </section>
  );
}
