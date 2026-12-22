"use server";

import { randomUUID } from "crypto";
import { kickSurveyReports } from "@/lib/survey-reports/kick";
import { notifyBrandSurveyDataReady } from "@/lib/brand-survey-notify";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminOrNull, requireAdmin } from "@/lib/profile";
import { publicOrigin } from "@/lib/public-origin";
import { uploadImage } from "@/lib/storage";
import { DEFAULT_BACKGROUND_IMAGE_OPACITY } from "@/lib/survey-media";
import {
  validateQuestions,
  validContradictionRules,
  type ContradictionRuleDraft,
  type SurveyQuestionDraft,
} from "@/lib/surveys";
import { LOGIC_END } from "@/lib/survey-logic";
import type { SurveyContradictionRule, SurveyQuestion, SurveyQuestionConfig, SurveyTemplate } from "@/lib/types";

/** Rewrites skip-logic jump targets from builder keys to saved question ids. */
function withLogicTargets(config: SurveyQuestionConfig, idByKey: Map<string, string>): SurveyQuestionConfig {
  if (!config.logic?.length) return config;
  return {
    ...config,
    logic: config.logic.map((r) => (r.goto === LOGIC_END ? r : { ...r, goto: idByKey.get(r.goto) ?? r.goto })),
  };
}

export interface SurveyState {
  error?: string;
  success?: boolean;
}

// The upload actions below are called directly from client state (not via
// <form action>), from a screen (the builder canvas) that can hold unsaved
// questions — requireAdmin()'s redirect() on an expired session would throw
// that state away with a bare navigation. adminOrNull() + this message lets
// the screen show a readable, in-place error and keep the canvas intact.
const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Sign in again in another tab, then retry — your unsaved questions are still here.";

function str(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  return s || null;
}

// layout_mode gates which branding fields are meaningful: cover media and
// the shared background image only render in single_page mode
// (SurveyForm.tsx/PublicSurveyForm.tsx only read them there — a stepped
// survey uses per-question config.media_url/background_image_url instead),
// so a switch to 'stepped' clears both rather than leaving an orphaned
// upload nothing will ever show. Footer (name/tagline/logo) and accent
// color apply to both modes and are never cleared.
function brandingFields(formData: FormData) {
  const layoutMode = str(formData.get("layout_mode")) ?? "single_page";
  const coverMediaType = str(formData.get("cover_media_type"));
  // font_scale/font_family/question_text_color/body_text_color apply in
  // BOTH layout modes (unlike cover media/background above) — never cleared
  // on a layout switch.
  const rawScale = Number(str(formData.get("font_scale")) ?? "1");
  const fontScale = Number.isFinite(rawScale) ? Math.min(1.6, Math.max(0.8, rawScale)) : 1;
  // 0062 — whitelisted here as well as by the column checks, so a tampered
  // form gets a sane default rather than a raw constraint error.
  const rawSize = str(formData.get("question_font_size"));
  const questionFontSize = rawSize && ["sm", "md", "lg", "xl"].includes(rawSize) ? rawSize : "md";
  const rawOpacity = Number(str(formData.get("background_image_opacity")) ?? String(DEFAULT_BACKGROUND_IMAGE_OPACITY));
  const backgroundImageOpacity = Number.isFinite(rawOpacity)
    ? Math.round(Math.min(100, Math.max(0, rawOpacity)))
    : DEFAULT_BACKGROUND_IMAGE_OPACITY;
  const rawVideoFormat = str(formData.get("cover_video_format"));
  const coverVideoFormat =
    rawVideoFormat === "landscape" || rawVideoFormat === "portrait" ? rawVideoFormat : null;
  return {
    layout_mode: layoutMode,
    cover_media_url: layoutMode === "single_page" ? str(formData.get("cover_media_url")) : null,
    cover_media_type: layoutMode === "single_page" ? coverMediaType : null,
    background_image_url:
      layoutMode === "single_page" ? str(formData.get("background_image_url")) : null,
    footer_brand_name: str(formData.get("footer_brand_name")),
    footer_tagline: str(formData.get("footer_tagline")),
    footer_logo_url: str(formData.get("footer_logo_url")),
    accent_color: str(formData.get("accent_color")),
    font_scale: fontScale,
    font_family: str(formData.get("font_family")),
    question_text_color: str(formData.get("question_text_color")),
    body_text_color: str(formData.get("body_text_color")),
    question_font_size: questionFontSize,
    card_background_color: str(formData.get("card_background_color")),
    background_image_opacity: backgroundImageOpacity,
    cover_video_format: layoutMode === "single_page" && coverMediaType === "video" ? coverVideoFormat : null,
  };
}

/**
 * Response cap (GitHub #8, 0056; no buffer since 0122): the expected
 * participants. Blank = fall back to the campaign order form's figure (or no
 * cap). The old buffer column is no longer set from the form.
 */
function capFields(formData: FormData) {
  const expected = Number(String(formData.get("expected_participants") ?? "").trim());
  return {
    expected_participants: Number.isInteger(expected) && expected > 0 ? expected : null,
  };
}

export async function createSurveyTemplate(
  _prev: SurveyState,
  formData: FormData,
): Promise<SurveyState> {
  const { supabase, userId } = await requireAdmin();
  const title = str(formData.get("title"));
  if (!title) return { error: "Title is required." };
  const kind = str(formData.get("kind")) ?? "pre_event";
  const isPublic = formData.get("is_public") === "on";
  if (isPublic && kind !== "pre_event") {
    return { error: "Only pre-event surveys can be made public." };
  }

  const { data: created, error } = await supabase
    .from("survey_templates")
    .insert({
      title,
      kind,
      campaign_id: str(formData.get("campaign_id")),
      description: str(formData.get("description")),
      is_public: isPublic,
      show_intro_gate: formData.get("show_intro_gate") === "on",
      ...capFields(formData),
      intro_message: str(formData.get("intro_message")),
      thank_you_message: str(formData.get("thank_you_message")),
      created_by: userId,
      ...brandingFields(formData),
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  revalidatePath("/dashboard/admin/surveys");
  redirect(`/dashboard/admin/surveys/${created.id}`);
}

/**
 * Duplicate a survey so its questions can be reused for another campaign.
 * Copied: questions (with their options, pictures, skip logic and contradiction
 * rules), pre/post-event, layout and text sizes. Everything that belongs to the
 * original's client or run stays behind — campaign (and so its event and
 * dates), title, messages, footer brand, cover/background pictures, brand
 * colours, response limit, public link, responses, results and reports. New
 * survey_templates columns are left at their defaults unless added here.
 */
export async function duplicateSurveyTemplate(_prev: SurveyState, formData: FormData): Promise<SurveyState> {
  const { supabase, userId } = await requireAdmin();
  const sourceId = str(formData.get("source_id"));
  if (!sourceId) return { error: "Missing survey." };

  const [source, sourceQuestions, sourceRules] = await Promise.all([
    supabase
      .from("survey_templates")
      .select("kind, layout_mode, show_intro_gate, font_scale, font_family, question_font_size")
      .eq("id", sourceId)
      .maybeSingle<
        Pick<
          SurveyTemplate,
          "kind" | "layout_mode" | "show_intro_gate" | "font_scale" | "font_family" | "question_font_size"
        >
      >(),
    supabase.from("survey_questions").select("*").eq("template_id", sourceId).order("order_index"),
    supabase.from("survey_contradiction_rules").select("*").eq("template_id", sourceId),
  ]);
  const readError = source.error ?? sourceQuestions.error ?? sourceRules.error;
  if (readError) return { error: readError.message };
  if (!source.data) return { error: "Survey not found." };

  const { data: created, error } = await supabase
    .from("survey_templates")
    .insert({ ...source.data, title: "Untitled survey (copy)", created_by: userId })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const questions = (sourceQuestions.data ?? []) as SurveyQuestion[];
  const newIds = new Map(questions.map((q) => [q.id, randomUUID()]));
  // A copy that lost some of its questions or rules is worse than none.
  const undo = async (message: string): Promise<SurveyState> => {
    await supabase.from("survey_templates").delete().eq("id", created.id);
    return { error: `Couldn't duplicate this survey: ${message}` };
  };

  if (questions.length) {
    const { error: questionsError } = await supabase.from("survey_questions").insert(
      questions.map((q) => {
        const config = withLogicTargets(q.config ?? {}, newIds);
        // Someone confirmed the sensitive wording for the original's audience
        // and terms (#54); the new survey has to be confirmed on its own.
        delete config.sensitive_ack;
        return {
          id: newIds.get(q.id)!,
          template_id: created.id,
          order_index: q.order_index,
          type: q.type,
          prompt: q.prompt,
          help_text: q.help_text,
          options: q.options,
          config,
          required: q.required,
        };
      }),
    );
    if (questionsError) return undo(questionsError.message);
  }

  const rules = (sourceRules.data ?? []) as SurveyContradictionRule[];
  if (rules.length) {
    const { error: rulesError } = await supabase.from("survey_contradiction_rules").insert(
      rules.map((r) => ({
        template_id: created.id,
        question_a_id: newIds.get(r.question_a_id),
        value_a: r.value_a,
        question_b_id: newIds.get(r.question_b_id),
        value_b: r.value_b,
      })),
    );
    if (rulesError) return undo(rulesError.message);
  }

  revalidatePath("/dashboard/admin/surveys");
  redirect(`/dashboard/admin/surveys/${created.id}?copied=1`);
}

export async function updateSurveyTemplate(
  _prev: SurveyState,
  formData: FormData,
): Promise<SurveyState> {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  const title = str(formData.get("title"));
  if (!id || !title) return { error: "Title is required." };
  const kind = str(formData.get("kind")) ?? "pre_event";
  const isPublic = formData.get("is_public") === "on";
  if (isPublic && kind !== "pre_event") {
    return { error: "Only pre-event surveys can be made public." };
  }

  const { error } = await supabase
    .from("survey_templates")
    .update({
      title,
      kind,
      campaign_id: str(formData.get("campaign_id")),
      description: str(formData.get("description")),
      is_public: isPublic,
      show_intro_gate: formData.get("show_intro_gate") === "on",
      ...capFields(formData),
      intro_message: str(formData.get("intro_message")),
      thank_you_message: str(formData.get("thank_you_message")),
      ...brandingFields(formData),
    })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/admin/surveys");
  revalidatePath(`/dashboard/admin/surveys/${id}`);
  return { success: true };
}

/**
 * Delete-and-reinsert the whole question list, matching
 * `upsertRewardTiers`'s approach to the same "client-held repeatable-row
 * draft, one Save" shape. `survey_questions.unique (template_id, order_index)`
 * is non-deferrable, so an in-place reorder update can't satisfy it anyway —
 * delete-and-reinsert isn't a shortcut, it's the only option.
 *
 * Refused while `published`: the Supabase JS client can't wrap delete+insert
 * in one transaction, so a failed reinsert after a successful delete would
 * empty a live survey. Unpublish first, edit, republish.
 *
 * Also reinserts `survey_contradiction_rules` (0035). The delete above
 * cascades to any existing rules (they reference the old question rows), so
 * there's nothing to explicitly delete — only the reinsert, remapped from
 * the draft's stable `key` to the freshly-generated question id, since a
 * fresh insert of N rows in one statement isn't guaranteed to come back in
 * the same order (`order_index` is what's actually reliable).
 */
export async function saveSurveyQuestions(
  _prev: SurveyState,
  formData: FormData,
): Promise<SurveyState> {
  const { supabase } = await requireAdmin();
  const templateId = str(formData.get("template_id"));
  if (!templateId) return { error: "Missing survey." };

  const { data: tpl } = await supabase
    .from("survey_templates")
    .select("status")
    .eq("id", templateId)
    .maybeSingle<{ status: string }>();
  if (!tpl) return { error: "Survey not found." };
  if (tpl.status === "published") {
    return { error: "Unpublish this survey before editing its questions." };
  }

  // survey_answers.question_id is `on delete restrict` (migration 0033) —
  // an unpublish -> edit -> republish cycle on a survey that already has
  // responses would otherwise hit a raw foreign-key violation on the delete
  // below. Refuse in advance with a readable message instead.
  const { count: responseCount } = await supabase
    .from("survey_responses")
    .select("id", { count: "exact", head: true })
    .eq("template_id", templateId);
  if (responseCount) {
    return { error: "This survey already has responses — its questions can't be changed." };
  }

  let drafts: SurveyQuestionDraft[];
  let ruleDrafts: ContradictionRuleDraft[];
  try {
    drafts = JSON.parse(String(formData.get("questions") ?? "[]"));
    ruleDrafts = JSON.parse(String(formData.get("contradiction_rules") ?? "[]"));
  } catch {
    return { error: "Could not read the question list." };
  }

  const validationError = validateQuestions(drafts);
  if (validationError) return { error: validationError };

  const questionKeys = new Set(drafts.map((d) => d.key));
  const rules = validContradictionRules(ruleDrafts, questionKeys);

  // Ids are chosen here rather than by the database so skip-logic jumps
  // (config.logic[].goto, 0071), which the builder holds as draft keys, can be
  // rewritten to the new rows' ids in the same insert.
  const newIdByKey = new Map(drafts.map((d) => [d.key, randomUUID()]));
  const rows = drafts.map((d, i) => ({
    id: newIdByKey.get(d.key)!,
    template_id: templateId,
    order_index: i,
    type: d.type,
    prompt: d.prompt || null,
    help_text: d.help_text || null,
    options: d.options.length ? d.options : null,
    config: withLogicTargets(d.config ?? {}, newIdByKey),
    required: d.required,
  }));

  const { error: deleteError } = await supabase
    .from("survey_questions")
    .delete()
    .eq("template_id", templateId);
  if (deleteError) return { error: deleteError.message };

  const { data: inserted, error: insertError } = await supabase
    .from("survey_questions")
    .insert(rows)
    .select("id, order_index");
  if (insertError) return { error: insertError.message };

  if (rules.length && inserted) {
    const idByOrderIndex = new Map<number, string>(
      inserted.map((r: { id: string; order_index: number }) => [r.order_index, r.id]),
    );
    const idByKey = new Map(drafts.map((d, i) => [d.key, idByOrderIndex.get(i)]));

    const ruleRows = rules
      .map((r) => ({
        template_id: templateId,
        question_a_id: idByKey.get(r.questionAKey),
        value_a: r.valueA.trim(),
        question_b_id: idByKey.get(r.questionBKey),
        value_b: r.valueB.trim(),
      }))
      .filter(
        (r): r is typeof r & { question_a_id: string; question_b_id: string } =>
          !!r.question_a_id && !!r.question_b_id,
      );

    if (ruleRows.length) {
      const { error: rulesError } = await supabase
        .from("survey_contradiction_rules")
        .insert(ruleRows);
      if (rulesError) return { error: rulesError.message };
    }
  }

  // Deleting/reinserting children doesn't fire the parent's updated_at trigger.
  await supabase
    .from("survey_templates")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", templateId);

  revalidatePath(`/dashboard/admin/surveys/${templateId}`);
  return { success: true };
}

export interface UploadState {
  url?: string;
  error?: string;
}

/**
 * Called directly (not via <form action>) from QuestionInspector's file
 * input — the builder's own "Save" is a single JSON-serialised question
 * list (saveSurveyQuestions above), which can't carry a File. An image
 * uploads immediately on selection instead, into the same `media` bucket
 * onboarding/profile pickers use, and the returned URL is written straight
 * into that question's draft.config.media_url in the builder's client state.
 * Video stays a plain link field (4 Sep standup) — no upload path for it.
 */
/**
 * The shareable preview link for a survey (0143) — works before publishing,
 * needs no sign-in, saves nothing, no way into the admin portal. Called from
 * the "Copy link" buttons, so it answers with an error message, never a redirect.
 */
export async function surveyPreviewLink(templateId: string): Promise<{ url?: string; error?: string }> {
  const authed = await adminOrNull();
  if (!authed) return { error: SESSION_EXPIRED_MESSAGE };
  const { data: token, error } = await authed.supabase.rpc("survey_preview_token", { p_template_id: templateId });
  if (error || !token) return { error: "Couldn't make the preview link (has migration 0143 been applied?)." };
  return { url: `${publicOrigin()}/survey-preview/${token}` };
}

export async function uploadQuestionMedia(formData: FormData): Promise<UploadState> {
  const authed = await adminOrNull();
  if (!authed) return { error: SESSION_EXPIRED_MESSAGE };
  const { url, error } = await uploadImage(formData.get("file"), "survey-question", authed);
  if (error) return { error };
  if (!url) return { error: "Choose an image to upload." };
  return { url };
}

/**
 * Same shape as uploadQuestionMedia above, for a single_choice/
 * multiple_choice option's picture-choice thumbnail instead of the
 * question's own media — its own storage path segment ("survey-option") so
 * the two kinds of upload are tellable apart in the bucket.
 */
export async function uploadQuestionOptionImage(formData: FormData): Promise<UploadState> {
  const authed = await adminOrNull();
  if (!authed) return { error: SESSION_EXPIRED_MESSAGE };
  const { url, error } = await uploadImage(formData.get("file"), "survey-option", authed);
  if (error) return { error };
  if (!url) return { error: "Choose an image to upload." };
  return { url };
}

/**
 * Same shape as uploadQuestionMedia above, for a template's single
 * single_page-mode cover image instead of a per-question one — kept as its
 * own action (rather than reused) so the storage path segment
 * ("survey-cover") tells the two kinds of upload apart in the bucket.
 */
export async function uploadSurveyCoverMedia(formData: FormData): Promise<UploadState> {
  const authed = await adminOrNull();
  if (!authed) return { error: SESSION_EXPIRED_MESSAGE };
  const { url, error } = await uploadImage(formData.get("file"), "survey-cover", authed);
  if (error) return { error };
  if (!url) return { error: "Choose an image to upload." };
  return { url };
}

/** Footer logo — shown next to the brand name/tagline, both layout modes. */
export async function uploadSurveyLogo(formData: FormData): Promise<UploadState> {
  const authed = await adminOrNull();
  if (!authed) return { error: SESSION_EXPIRED_MESSAGE };
  const { url, error } = await uploadImage(formData.get("file"), "survey-logo", authed);
  if (error) return { error };
  if (!url) return { error: "Choose an image to upload." };
  return { url };
}

/** Template-wide decorative background — single_page layout only, same
 *  "one for the whole survey" scope as uploadSurveyCoverMedia. */
export async function uploadSurveyBackground(formData: FormData): Promise<UploadState> {
  const authed = await adminOrNull();
  if (!authed) return { error: SESSION_EXPIRED_MESSAGE };
  const { url, error } = await uploadImage(formData.get("file"), "survey-background", authed);
  if (error) return { error };
  if (!url) return { error: "Choose an image to upload." };
  return { url };
}

/**
 * Publishes a survey, saying why when it can't (QA 30 Oct #4: every refusal
 * used to return silently, so Publish looked like it did nothing).
 */
export async function publishSurveyTemplate(_prev: SurveyState, formData: FormData): Promise<SurveyState> {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return { error: "Missing survey." };

  const { data: tpl } = await supabase
    .from("survey_templates")
    .select("campaign_id, kind")
    .eq("id", id)
    .maybeSingle<{ campaign_id: string | null; kind: string }>();
  if (!tpl) return { error: "Survey not found." };
  // The DB constraint would refuse this anyway; say so before trying.
  if (!tpl.campaign_id) {
    return { error: "Link this survey to a campaign (in Survey details) before publishing." };
  }

  const { count: questionCount } = await supabase
    .from("survey_questions")
    .select("id", { count: "exact", head: true })
    .eq("template_id", id);
  if (!questionCount) {
    return { error: "This survey has no saved questions. Add questions and click “Save changes” before publishing." };
  }

  // A rating-group row still named "Item 3" is the builder's placeholder, left
  // behind (audit, 18 Nov: a live survey). Name it or delete it first.
  const { data: groupRows } = await supabase
    .from("survey_questions")
    .select("prompt, config")
    .eq("template_id", id)
    .eq("type", "scale");
  const placeholder = ((groupRows ?? []) as { prompt: string | null; config: { group_id?: string } | null }[]).find(
    (r) => r.config?.group_id && /^item\s*\d+$/i.test((r.prompt ?? "").trim()),
  );
  if (placeholder) {
    return {
      error: `A rating row is still called “${(placeholder.prompt ?? "").trim()}” — that's a placeholder. Rename it or delete the row, save, then publish.`,
    };
  }

  const { count: conflicting } = await supabase
    .from("survey_templates")
    .select("id", { count: "exact", head: true })
    .eq("campaign_id", tpl.campaign_id)
    .eq("kind", tpl.kind)
    .eq("status", "published")
    .neq("id", id);
  if (conflicting) {
    return {
      error: `Another ${tpl.kind === "pre_event" ? "pre-event" : "post-event"} survey is already published for this campaign. Unpublish it first.`,
    };
  }

  const { error } = await supabase
    .from("survey_templates")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/admin/surveys");
  revalidatePath(`/dashboard/admin/surveys/${id}`);
  return { success: true };
}

export async function unpublishSurveyTemplate(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return;
  await supabase.from("survey_templates").update({ status: "draft" }).eq("id", id);
  revalidatePath("/dashboard/admin/surveys");
  revalidatePath(`/dashboard/admin/surveys/${id}`);
}

export async function archiveSurveyTemplate(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return;
  await supabase.from("survey_templates").update({ status: "archived" }).eq("id", id);
  // An archived survey has closed: its report starts now (0127).
  kickSurveyReports();
  revalidatePath("/dashboard/admin/surveys");
  revalidatePath(`/dashboard/admin/surveys/${id}`);
}

/**
 * "Generate report now" (0127): queue a Campaign Performance Report for this
 * survey whether or not it has closed — for a survey that closed before
 * automatic reports existed, a re-run, or a report while it's still open.
 */
export async function requestSurveyReport(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return;
  const back = `/dashboard/admin/surveys/${id}/results`;
  const { data, error } = await supabase.rpc("request_survey_report", { p_template_id: id });
  const result = error ? "error" : String((data as { result?: string } | null)?.result ?? "error");
  if (error) console.error("[requestSurveyReport] rpc failed", error.message);
  // Also on "already_queued": a run that stopped without finishing (its function
  // ran out of time) stays "running" until the worker next starts, and the
  // worker restarts it (claim_survey_report_job, 0127) — so this unsticks it.
  if (result === "queued" || result === "already_queued") kickSurveyReports();
  revalidatePath(back);
  redirect(`${back}?report=${encodeURIComponent(result)}#auto-report`);
}

/**
 * Share a survey's results and anonymised data with the campaign's brand
 * before it closes (0138) — or stop sharing. Once the survey closes the brand
 * has it anyway; stopping only matters while it's still open.
 */
export async function setSurveyBrandSharing(formData: FormData) {
  const { supabase, userId } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return;
  const share = formData.get("share") === "1";
  const back = `/dashboard/admin/surveys/${id}/results`;
  const { error } = await supabase
    .from("survey_templates")
    .update(share ? { brand_shared_at: new Date().toISOString(), brand_shared_by: userId } : { brand_shared_at: null, brand_shared_by: null })
    .eq("id", id);
  if (error) {
    console.error("[setSurveyBrandSharing]", id, error.message);
    redirect(`${back}?brand=error#brand-access`);
  }
  await supabase.rpc("log_admin_action", {
    p_action: share ? "survey.brand_share" : "survey.brand_unshare",
    p_target_type: "survey_template",
    p_target_id: id,
    p_detail: {},
  });
  if (share) await notifyBrandSurveyDataReady(supabase, id);
  revalidatePath(back);
  revalidatePath("/dashboard/admin/reports");
  redirect(`${back}?brand=${share ? "shared" : "unshared"}#brand-access`);
}

export async function unarchiveSurveyTemplate(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return;
  await supabase.from("survey_templates").update({ status: "draft" }).eq("id", id);
  revalidatePath("/dashboard/admin/surveys");
  revalidatePath(`/dashboard/admin/surveys/${id}`);
}

/**
 * Rebuilds a survey's results counters from its raw responses (0059's
 * rebuild_survey_stats). The counters update themselves on every response;
 * this is the safety net if they ever look wrong.
 */
export async function recalculateSurveyResults(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData.get("id"));
  if (!id) return;
  await supabase.rpc("rebuild_survey_stats", { p_template_id: id });
  revalidatePath(`/dashboard/admin/surveys/${id}/results`);
  redirect(`/dashboard/admin/surveys/${id}/results?recalculated=1`);
}
