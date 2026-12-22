import Link from "next/link";
import { publicOrigin } from "@/lib/public-origin";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, StatusBadge } from "@/components/dashboard/ui";
import type { SurveyContradictionRule, SurveyQuestion, SurveyTemplate } from "@/lib/types";
import { contradictionRuleRowToDraft, questionRowToDraft } from "@/lib/surveys";
import {
  unpublishSurveyTemplate,
  archiveSurveyTemplate,
  unarchiveSurveyTemplate,
} from "../actions";
import { SurveyTemplateForm, type CampaignOption } from "../SurveyTemplateForm";
import { SurveyBuilder } from "./SurveyBuilder";
import { CopyLinkButton } from "./preview/CopyLinkButton";
import { formatEventDateTime } from "@/lib/event-time";
import { campaignLabel } from "@/lib/campaign-requests";

import { PublishSurveyForm } from "../PublishSurveyForm";
import { DuplicateSurveyForm } from "../DuplicateSurveyForm";
import { sensitiveFlags, unacknowledgedFlags, type SensitiveAck } from "@/lib/survey-sensitive";
export const metadata = { title: "Edit survey · Admin" };

// Starting a survey report runs the worker after the response (kickSurveyReports,
// 0127) — it needs up to 5 minutes, or it stops part-way and the run looks stuck.
export const maxDuration = 300;

export default async function EditSurveyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ copied?: string }>;
}) {
  const { id } = await params;
  const justCopied = (await searchParams).copied === "1";
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [{ data: template }, { data: questionRows }, { data: campaignRows }, { data: ruleRows }] =
    await Promise.all([
      supabase.from("survey_templates").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("survey_questions")
        .select("*")
        .eq("template_id", id)
        .order("order_index"),
      supabase
        .from("campaigns")
        .select("id, reference, campaign_name, brands(brand_name)")
        .order("created_at", { ascending: false }),
      supabase.from("survey_contradiction_rules").select("*").eq("template_id", id),
    ]);
  if (!template) notFound();

  const tpl = template as SurveyTemplate;
  const questions = (questionRows ?? []) as SurveyQuestion[];
  // Saved questions whose wording touches a sensitive category nobody has
  // acknowledged yet (#54) — Publish asks once more if there are any.
  const unacknowledgedSensitive = questions
    .filter((q) => unacknowledgedFlags(sensitiveFlags(q), q.config?.sensitive_ack as SensitiveAck | undefined).length > 0)
    .map((q) => q.prompt || q.config?.group_prompt || "Untitled question");
  const rules = (ruleRows ?? []) as SurveyContradictionRule[];
  const campaigns = (campaignRows ?? []) as unknown as {
    id: string;
    reference: string;
    campaign_name: string | null;
    brands: { brand_name: string } | null;
  }[];

  // Context for the admin while they're authoring/editing — which campaign
  // and (once matched) which actual event this survey is attached to, so
  // "what am I building this for" doesn't require a tab switch.
  const campaign = tpl.campaign_id ? campaigns.find((c) => c.id === tpl.campaign_id) : null;
  let sponsoredEvent: {
    reference: string;
    name: string;
    event_date: string | null;
    start_time: string | null;
    timezone: string | null;
    status: string;
  } | null = null;
  if (tpl.campaign_id) {
    // A campaign can carry several sponsored_events rows (withdrawn siblings
    // from 0022's conflict handling, etc.) — .maybeSingle() errors on more
    // than one match, so filter to the live ones and take the most recent
    // rather than assuming exactly zero or one row exists.
    const { data: evRows } = await supabase
      .from("sponsored_events")
      .select("reference, name, event_date, start_time, timezone, status")
      .eq("campaign_id", tpl.campaign_id)
      .in("status", ["confirmed", "completed"])
      .order("created_at", { ascending: false })
      .limit(1);
    sponsoredEvent = evRows?.[0] ?? null;
  }

  // publicOrigin() — never empty or localhost, so the copied link always works for others.
  const publicUrl = `${publicOrigin()}/survey/${tpl.id}`;
  // The live page only serves a published, public, pre-event survey.
  const liveLinkWorks = tpl.status === "published" && tpl.is_public && tpl.kind === "pre_event";

  return (
    <div>
      <PageHeader
        title={tpl.title}
        subtitle={`${tpl.kind === "pre_event" ? "Pre-event" : "Post-event"} survey`}
        action={<StatusBadge status={tpl.status} />}
      />
      <Link
        href="/dashboard/admin/surveys"
        className="mb-4 inline-block text-sm text-[var(--color-brand)]"
      >
        ← Back to surveys
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href={`/dashboard/admin/surveys/${tpl.id}/preview`} className="btn btn-ghost text-sm">
          Preview
        </Link>
        <DuplicateSurveyForm id={tpl.id} />
        {tpl.status === "draft" && (
          <>
            <PublishSurveyForm id={tpl.id} sensitive={unacknowledgedSensitive} />
            <form action={archiveSurveyTemplate}>
              <input type="hidden" name="id" value={tpl.id} />
              <button type="submit" className="btn btn-ghost text-sm">
                Archive
              </button>
            </form>
          </>
        )}
        {tpl.status === "published" && (
          <form action={unpublishSurveyTemplate}>
            <input type="hidden" name="id" value={tpl.id} />
            <button type="submit" className="btn btn-ghost text-sm">
              Unpublish to edit
            </button>
          </form>
        )}
        {tpl.status === "archived" && (
          <form action={unarchiveSurveyTemplate}>
            <input type="hidden" name="id" value={tpl.id} />
            <button type="submit" className="btn btn-ghost text-sm">
              Restore to draft
            </button>
          </form>
        )}
      </div>

      {justCopied && (
        <div className="card mb-6 p-4 text-sm" role="status">
          <p className="font-semibold text-[var(--color-ink)]">This is a new draft with the same questions.</p>
          <p className="mt-1 text-[var(--color-ink-soft)]">
            The original&apos;s campaign, event, dates, branding, messages, response limit and responses were not
            copied. Give it a title and campaign in Survey details, and check the question wording and pictures —
            they may still mention the original brand.
          </p>
        </div>
      )}

      <div className="card mb-6 p-4 text-sm">
        <p className="font-medium text-[var(--color-ink)]">
          {campaign ? (
            <>
              {campaignLabel(campaign)}
              {campaign.brands?.brand_name ? ` · ${campaign.brands.brand_name}` : ""}
            </>
          ) : (
            "No campaign linked yet"
          )}
        </p>
        {sponsoredEvent ? (
          <p className="mt-1 text-[var(--color-ink-soft)]">
            {sponsoredEvent.name} ({sponsoredEvent.reference}) ·{" "}
            {formatEventDateTime({
              date: sponsoredEvent.event_date,
              time: sponsoredEvent.start_time,
              timeZone: sponsoredEvent.timezone,
            }) || "date TBC"}{" "}
            · {sponsoredEvent.status}
          </p>
        ) : campaign ? (
          <p className="mt-1 text-[var(--color-ink-soft)]">
            No partnered event matched to this campaign yet.
          </p>
        ) : null}
      </div>

      {liveLinkWorks ? (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-sm">
            <p className="font-medium text-[var(--color-ink)]">Live survey link</p>
            <p className="text-[var(--color-ink-soft)]">
              The real survey, now published. Share it anywhere — people create an account or sign in (email or Google)
              before they answer.
            </p>
          </div>
          <CopyLinkButton url={publicUrl} />
        </div>
      ) : (
        <p className="mb-6 text-sm text-[var(--color-ink-soft)]">
          {tpl.status !== "published"
            ? "The live survey link appears here once the survey is published. Until then, use Preview to share a preview link."
            : tpl.kind !== "pre_event"
              ? "Post-event surveys are reached from the event, not by a public link."
              : "This survey is published but not public, so it has no open link."}
        </p>
      )}

      <details className="card mb-6 p-5" open={justCopied}>
        <summary className="cursor-pointer font-semibold text-[var(--color-ink)]">
          Survey details
        </summary>
        <div className="mt-4">
          {/* Keyed to updated_at so a successful save remounts the form with
              fresh defaultValues — React 19 resets an action's <form> to its
              ORIGINAL mount-time defaults on success, which would otherwise
              revert the campaign/kind selects to what they were before this
              same save. */}
          <SurveyTemplateForm
            key={tpl.updated_at}
            template={tpl}
            campaigns={campaigns.map<CampaignOption>((c) => ({
              id: c.id,
              reference: c.reference,
              campaign_name: c.campaign_name ?? null,
              brand_name: c.brands?.brand_name ?? null,
            }))}
          />
        </div>
      </details>

      {tpl.status === "published" ? (
        <div className="card p-6 text-sm text-[var(--color-ink-soft)]">
          This survey is published — its questions are locked. Click{" "}
          <strong>Unpublish to edit</strong> above to change them.
        </div>
      ) : null}

      <SurveyBuilder
        templateId={tpl.id}
        initialQuestions={questions.map(questionRowToDraft)}
        initialRules={rules.map(contradictionRuleRowToDraft)}
        editable={tpl.status !== "published"}
        layoutMode={tpl.layout_mode}
      />
    </div>
  );
}
