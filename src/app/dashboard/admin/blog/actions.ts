"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/profile";
import { uploadImage } from "@/lib/storage";
import { BLOG_AUDIENCES, SLUG_RE, slugify } from "@/lib/blog";
import { ukLocalInputToIso } from "@/lib/format";

export interface BlogPostState {
  error?: string;
}

const str = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s : null;
};

/**
 * Create or update a blog post (0141). Buttons say what happens:
 * intent=draft keeps it hidden, intent=publish makes it live (now, or at the
 * scheduled time), intent=unpublish takes it back down.
 */
export async function saveBlogPost(_prev: BlogPostState, formData: FormData): Promise<BlogPostState> {
  const { supabase, userId } = await requireAdmin();
  const postId = str(formData.get("post_id"));
  const intent = String(formData.get("intent") ?? "draft");

  const title = str(formData.get("title"));
  if (!title) return { error: "Give the post a title." };
  if (title.length > 200) return { error: "The title can be at most 200 characters." };
  const slug = str(formData.get("slug")) ? slugify(String(formData.get("slug"))) : slugify(title);
  if (!SLUG_RE.test(slug)) return { error: "The web address can only use lowercase letters, numbers and dashes." };
  const body = String(formData.get("body_md") ?? "");
  if (intent === "publish" && body.trim().length < 50) return { error: "Write the article before publishing it." };

  const audienceRaw = String(formData.get("audience") ?? "all");
  const audience = BLOG_AUDIENCES.some((a) => a.value === audienceRaw) ? audienceRaw : "all";
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
  const seoTitle = str(formData.get("seo_title"));
  const seoDescription = str(formData.get("seo_description"));
  if (seoTitle && seoTitle.length > 70) return { error: "The search title can be at most 70 characters." };
  if (seoDescription && seoDescription.length > 170) return { error: "The search description can be at most 170 characters." };
  const excerpt = str(formData.get("excerpt"));
  if (excerpt && excerpt.length > 500) return { error: "The summary can be at most 500 characters." };

  // Optional scheduled publish time (UK time, from a datetime-local input).
  const when = str(formData.get("published_at"));
  let publishedAt: string | null | undefined = undefined;
  if (when) {
    const iso = ukLocalInputToIso(when);
    if (!iso || Number.isNaN(new Date(iso).getTime())) return { error: "That publish date doesn't look right." };
    publishedAt = iso;
  }

  const cover = await uploadImage(formData.get("cover_image"), "blog-cover", { supabase, userId });
  if (cover.error) return { error: cover.error };

  const row: Record<string, unknown> = {
    title,
    slug,
    excerpt,
    body_md: body,
    author_name: str(formData.get("author_name")),
    audience,
    tags,
    seo_title: seoTitle,
    seo_description: seoDescription,
    cover_image_alt: str(formData.get("cover_image_alt")),
    updated_by: userId,
  };
  if (cover.url) row.cover_image_url = cover.url;
  if (formData.get("remove_cover") === "on") row.cover_image_url = null;
  if (intent === "publish") row.status = "published";
  if (intent === "unpublish") {
    row.status = "draft";
    row.published_at = null;
  }
  if (publishedAt !== undefined && intent !== "unpublish") row.published_at = publishedAt;

  const { data, error } = postId
    ? await supabase.from("blog_posts").update(row).eq("id", postId).select("id, slug").single()
    : await supabase
        .from("blog_posts")
        .insert({ ...row, status: intent === "publish" ? "published" : "draft", created_by: userId })
        .select("id, slug")
        .single();
  if (error) {
    if (error.code === "23505") return { error: "Another post already uses that web address — change the slug." };
    return { error: error.message };
  }

  revalidatePath("/blog");
  revalidatePath(`/blog/${data.slug}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/dashboard/admin/blog");
  revalidatePath(`/dashboard/admin/blog/${data.id}`);
  redirect(`/dashboard/admin/blog/${data.id}?saved=${intent}`);
}

export async function deleteBlogPost(formData: FormData) {
  const { supabase } = await requireAdmin();
  const postId = str(formData.get("post_id"));
  if (!postId) return;
  const { data } = await supabase.from("blog_posts").delete().eq("id", postId).select("slug").maybeSingle();
  revalidatePath("/blog");
  if (data?.slug) revalidatePath(`/blog/${data.slug}`);
  revalidatePath("/dashboard/admin/blog");
  redirect("/dashboard/admin/blog?deleted=1");
}
