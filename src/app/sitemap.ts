import type { MetadataRoute } from "next";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { publicOrigin } from "@/lib/public-origin";
import { newLegalInForce } from "@/lib/legal-versions";

export const revalidate = 3600;

/** Public pages plus every published blog post (Daily Standup 9 Dec: SEO). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  const now = new Date();
  const pages = [
    "", "/how-it-works", "/brands", "/packages", "/artists", "/audience", "/events", "/blog",
    "/about", "/contact", "/terms", "/terms/brands", "/terms/artists", "/terms/audience", "/privacy", "/cookies",
    // Version 1.1 policies exist only from 01 Jan 2027 (they 404 before).
    // /data-retention is left out while it is hidden (client, 18 Dec 2026).
    ...(newLegalInForce() ? ["/third-party"] : []),
  ].map((p) => ({ url: `${origin}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));

  let posts: { slug: string; updated_at: string }[] = [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const supabase = createAnonClient(url, key, { auth: { persistSession: false } });
      const { data } = await supabase
        .from("blog_posts")
        .select("slug, updated_at")
        .eq("status", "published")
        .lte("published_at", now.toISOString())
        .order("published_at", { ascending: false })
        .limit(1000);
      posts = (data ?? []) as typeof posts;
    } catch {
      posts = [];
    }
  }
  return [
    ...pages,
    ...posts.map((p) => ({
      url: `${origin}/blog/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
