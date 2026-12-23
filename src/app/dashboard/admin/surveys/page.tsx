import Link from "next/link";
import { surveyBlocks } from "@/lib/surveys";
import type { SurveyQuestion } from "@/lib/types";
import { publicOrigin } from "@/lib/public-origin";
import { CopySurveyLinkButton } from "@/components/surveys/CopySurveyLinkButton";
import { surveyCapacity } from "@/lib/survey-capacity";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState, StatusBadge } from "@/components/dashboard/ui";
import {
  unpublishSurveyTemplate,
  archiveSurveyTemplate,
  unarchiveSurveyTemplate,
} from "./actions";
import { campaignLabel } from "@/lib/campaign-requests";
import { PublishSurveyForm } from "./PublishSurveyForm";
import { DuplicateSurveyForm } from "./DuplicateSurveyForm";

export const metadata = { title: "Surveys · Admin" };

// Starting a survey report runs the worker after the response (kickSurveyReports,
// 0127) — it needs up to 5 minutes, or it stops part-way and the run looks stuck.
export const maxDuration = 300;

interface Row {
  id: string;
  title: string;
  kind: string;
  status: string;
  is_public: boolean;
  created_at: string;
  campaigns: { reference: string; campaign_name: string | null; brands: { brand_name: string } | null } | null;
}

export default async function AdminSurveysPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: templateRows }, { data: questionRows }] = await Promise.all([
    supabase
      .from("survey_templates")
      .select("id, title, kind, status, is_public, created_at, campaigns(reference, campaign_name, brands(brand_name))")
      .order("created_at", { ascending: false }),
    supabase.from("survey_questions").select("template_id, type, config").order("order_index"),
  ]);

  const templates = (templateRows ?? []) as unknown as Row[];
  // Responses vs. the cap (#8, 0056) — one small RPC per survey.
  const capacities = new Map(
    await Promise.all(
      templates.map(async (t) => [t.id, await surveyCapacity(supabase, t.id)] as const),
    ),
  );
  // Extra responses per survey (0131): over the limit, and without a code.
  const extras = new Map(
    await Promise.all(
      templates.map(async (t) => {
        const { data } = await supabase.rpc("survey_code_summary", { p_template_id: t.id });
        const row = ((data ?? []) as { over_limit: number; without_code: number }[])[0];
        return [t.id, row ?? null] as const;
      }),
    ),
  );
  // A rating group counts as one question, as respondents see it (FB-40).
  const questionCounts = new Map(
    templates.map((t) => [t.id, surveyBlocks(((questionRows ?? []) as SurveyQuestion[]).filter((q) => q.template_id === t.id)).length]),
  );

  return (
    <div>
      <PageHeader
        title="Surveys"
        subtitle="Build pre-event and post-event research surveys for a campaign."
        action={
          <Link href="/dashboard/admin/surveys/new" className="btn btn-primary">
            + New survey
          </Link>
        }
      />

      {templates.length === 0 ? (
        <EmptyState
          icon="📝"
          title="No surveys yet"
          body="Create a pre-event or post-event survey and drag questions into it."
          cta={{ href: "/dashboard/admin/surveys/new", label: "Create a survey" }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => {
            const count = questionCounts.get(t.id) ?? 0;
            return (
              <div key={t.id} className="card flex flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{t.title}</h3>
                  <div className="flex items-center gap-1.5">
                    {t.is_public && (
                      <span className="chip bg-[var(--color-sage)] text-[var(--color-olive-deep)]">
                        Public
                      </span>
                    )}
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                  {t.kind === "pre_event" ? "Pre-event" : "Post-event"} · {count}{" "}
                  question{count === 1 ? "" : "s"}
                </p>
                {(() => {
                  const cap = capacities.get(t.id);
                  if (!cap) return null;
                  return (
                    <p className={`mt-1 text-sm ${cap.is_full ? "font-semibold text-[var(--color-accent)]" : "text-[var(--color-ink-soft)]"}`}>
                      {cap.responses} response{cap.responses === 1 ? "" : "s"}
                      {cap.response_limit != null ? ` received · limit ${cap.response_limit}` : " received · no limit"}
                      {cap.is_full ? " · closed" : ""}
                    </p>
                  );
                })()}
                {(() => {
                  const x = extras.get(t.id);
                  if (!x || (x.over_limit === 0 && x.without_code === 0)) return null;
                  return (
                    <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
                      {x.over_limit > 0 && (
                        <span className="chip bg-[var(--color-gold)]">{x.over_limit} extra (over the limit)</span>
                      )}
                      {x.without_code > 0 && (
                        <span className="chip bg-[var(--color-pink)]">{x.without_code} without a code</span>
                      )}
                    </p>
                  );
                })()}
                <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                  {t.campaigns
                    ? `${campaignLabel(t.campaigns)}${t.campaigns.brands ? ` · ${t.campaigns.brands.brand_name}` : ""}`
                    : "No campaign linked yet"}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/10 pt-3">
                  <Link
                    href={`/dashboard/admin/surveys/${t.id}`}
                    className="btn btn-ghost text-sm"
                  >
                    Edit
                  </Link>
                  <Link
                    href={`/dashboard/admin/surveys/${t.id}/preview`}
                    className="btn btn-ghost text-sm"
                  >
                    Preview
                  </Link>
                  <Link
                    href={`/dashboard/admin/surveys/${t.id}/results`}
                    className="btn btn-ghost text-sm"
                  >
                    Results
                  </Link>
                  <DuplicateSurveyForm id={t.id} />
                  {t.status !== "archived" && (
                    <CopySurveyLinkButton
                      templateId={t.id}
                      liveUrl={
                        t.status === "published" && t.is_public && t.kind === "pre_event"
                          ? `${publicOrigin()}/survey/${t.id}`
                          : null
                      }
                    />
                  )}
                  {t.status === "draft" && (
                    <>
                      <PublishSurveyForm id={t.id} className="btn btn-ghost text-sm" />
                      <form action={archiveSurveyTemplate}>
                        <input type="hidden" name="id" value={t.id} />
                        <button type="submit" className="btn btn-ghost text-sm">
                          Archive
                        </button>
                      </form>
                    </>
                  )}
                  {t.status === "published" && (
                    <form action={unpublishSurveyTemplate}>
                      <input type="hidden" name="id" value={t.id} />
                      <button type="submit" className="btn btn-ghost text-sm">
                        Unpublish
                      </button>
                    </form>
                  )}
                  {t.status === "archived" && (
                    <form action={unarchiveSurveyTemplate}>
                      <input type="hidden" name="id" value={t.id} />
                      <button type="submit" className="btn btn-ghost text-sm">
                        Restore to draft
                      </button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
