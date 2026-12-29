"use server";

import { createClient } from "@/lib/supabase/server";
import { guideState, PAGE_HINTS, type GuideState, type HintKey } from "@/lib/brand-guide";

/**
 * Remembers what the signed-in brand has seen. The session is refreshed so the
 * token pages read (sessionUser) carries it straight away. A failure is only
 * logged: the worst case is the help showing again.
 */
async function save(change: (now: GuideState) => GuideState) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.auth.updateUser({ data: { brand_guide: change(guideState(user)) } });
  if (error) {
    console.error("brand guide not saved", error.message);
    return;
  }
  await supabase.auth.refreshSession();
}

export async function markTourSeen() {
  await save((now) => ({ ...now, tour: true }));
}

export async function dismissHint(key: HintKey) {
  if (!(key in PAGE_HINTS)) return;
  await save((now) => ({ ...now, hints: [...new Set([...(now.hints ?? []), key])] }));
}
