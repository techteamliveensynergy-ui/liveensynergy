"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/profile";
import { SOCIAL_PLATFORMS } from "@/lib/social-links";
import { SOCIAL_LINKS_TAG } from "@/lib/social-links-server";
import { normaliseUrl } from "@/lib/urls";

export interface SocialState {
  error?: string;
  success?: boolean;
  /** What was typed, so a refused save doesn't clear the form. */
  values?: Record<string, string>;
}

export async function saveSocialLinks(_prev: SocialState, formData: FormData): Promise<SocialState> {
  const { supabase } = await requireAdmin();
  const values: Record<string, string> = {};
  for (const p of SOCIAL_PLATFORMS) values[p.key] = String(formData.get(p.key) ?? "").trim();

  const save: { platform: string; url: string; updated_at: string }[] = [];
  const clear: string[] = [];
  for (const p of SOCIAL_PLATFORMS) {
    if (!values[p.key]) {
      clear.push(p.key);
      continue;
    }
    const { url, error } = normaliseUrl(values[p.key], `The ${p.label} link`);
    if (error || !url) return { error: error ?? `The ${p.label} link isn't valid.`, values };
    const host = new URL(url).hostname.toLowerCase();
    if (!p.hosts.some((h) => host === h || host.endsWith(`.${h}`))) {
      return { error: `The ${p.label} link should be on ${p.hosts[0]}.`, values };
    }
    save.push({ platform: p.key, url, updated_at: new Date().toISOString() });
  }

  if (save.length) {
    const { error } = await supabase.from("site_social_links").upsert(save);
    if (error) return { error: error.message, values };
  }
  if (clear.length) {
    const { error } = await supabase.from("site_social_links").delete().in("platform", clear);
    if (error) return { error: error.message, values };
  }

  revalidateTag(SOCIAL_LINKS_TAG);
  revalidatePath("/", "layout");
  return { success: true, values };
}
