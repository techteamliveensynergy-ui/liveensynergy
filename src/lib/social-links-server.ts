import "server-only";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { toSocialLinks, type SocialLinks } from "./social-links";

export const SOCIAL_LINKS_TAG = "social-links";

/**
 * The links as any visitor sees them. Read without cookies and cached, so the
 * footer doesn't make every public page dynamic. No links (or no table yet)
 * simply shows no icons.
 */
export const publicSocialLinks = unstable_cache(
  async (): Promise<SocialLinks> => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return {};
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await supabase.from("site_social_links").select("platform, url");
    return toSocialLinks(data);
  },
  [SOCIAL_LINKS_TAG],
  { tags: [SOCIAL_LINKS_TAG], revalidate: 300 },
);
