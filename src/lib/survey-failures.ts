import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/service";

/** Keep trying a job this long while an outside service is down (0146). */
export const SERVICE_WAIT_MAX_MS = 14 * 24 * 60 * 60 * 1000;

const MINUTE = 60_000;

/**
 * When to try again after an outside service failed `failures` times in a row.
 * A refused call costs nothing, so at most an hour apart; one that ran until it
 * timed out may still be billed, so those back off up to six hours.
 */
export function serviceRetryDelayMs(failures: number, timedOut: boolean): number {
  return timedOut
    ? Math.min(15 * MINUTE * 2 ** (failures - 1), 360 * MINUTE)
    : Math.min(15 * MINUTE * failures, 60 * MINUTE);
}

export interface SurveyFailure {
  key: string;
  source: "report" | "analysis" | "submission";
  label: string;
  message: string;
  templateId?: string | null;
  reportId?: string | null;
  isService?: boolean;
  nextRetryAt?: string | null;
  gaveUp?: boolean;
}

/** Adds to the failure log. Never throws: logging must not cause a failure. */
export async function logSurveyFailure(service: SupabaseClient, f: SurveyFailure): Promise<void> {
  try {
    const { error } = await service.rpc("log_survey_failure", {
      p_key: f.key,
      p_source: f.source,
      p_label: f.label,
      p_message: f.message,
      p_template_id: f.templateId ?? null,
      p_report_id: f.reportId ?? null,
      p_is_service: f.isService ?? false,
      p_next_retry_at: f.nextRetryAt ?? null,
      p_gave_up: f.gaveUp ?? false,
    });
    if (error) console.error("[survey-failures] log failed", f.key, error.message);
  } catch (err) {
    console.error("[survey-failures] log failed", f.key, err);
  }
}

export async function resolveSurveyFailure(service: SupabaseClient, key: string): Promise<void> {
  try {
    const { error } = await service.rpc("resolve_survey_failure", { p_key: key });
    if (error) console.error("[survey-failures] resolve failed", key, error.message);
  } catch (err) {
    console.error("[survey-failures] resolve failed", key, err);
  }
}

const submissionKey = (templateId: string, profileId: string) => `submission:${templateId}:${profileId}`;

/** A respondent pressed Submit and we couldn't save it. Holds no answers and no personal details. */
export async function logSubmissionFailure(templateId: string, profileId: string | null, message: string) {
  const service = createServiceClient();
  if (!service || !templateId) return;
  await logSurveyFailure(service, {
    key: submissionKey(templateId, profileId ?? "unknown"),
    source: "submission",
    label: "A survey response couldn't be saved",
    message,
    templateId,
  });
}

export async function resolveSubmissionFailure(templateId: string, profileId: string) {
  const service = createServiceClient();
  if (service) await resolveSurveyFailure(service, submissionKey(templateId, profileId));
}
