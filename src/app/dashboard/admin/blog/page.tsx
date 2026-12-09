import Link from "next/link";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { blogAudienceLabel, readingMinutes, type BlogPost } from "@/lib/blog";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata = { title: "Blog · Admin" };

/** Admin → Blog (0141): every post, drafts included, newest first. */
export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("blog_posts")
    .select("id, slug, title, status, published_at, updated_at, audience, body_md, author_name")
    .order("updated_at", { ascending: false });
  const posts = (data ?? []) as Pick<BlogPost, "id" | "slug" | "title" | "status" | "published_at" | "updated_at" | "audience" | "body_md" | "author_name">[];
  const now = Date.now();

  return (
    <div>
      <PageHeader
        title="Blog"
        subtitle="Articles on the public site at /blog — written here, published when ready."
        action={
          <Link href="/dashboard/admin/blog/new" className="btn btn-primary">
            + New post
          </Link>
        }
      />
      {sp.deleted && (
        <p role="status" className="mb-4 rounded-xl bg-[var(--color-sage)]/60 px-4 py-3 text-sm text-[var(--color-olive-deep)]">
          Post deleted.
        </p>
      )}
      {posts.length === 0 ? (
        <EmptyState
          icon="✍️"
          title="No posts yet"
          body="Write the first article — guides that answer what brands, artists and audiences ask bring people to the site from Google and AI search."
          cta={{ href: "/dashboard/admin/blog/new", label: "Write a post" }}
        />
      ) : (
        <div className="card divide-y divide-black/10">
          {posts.map((p) => {
            const scheduled = p.status === "published" && p.published_at && new Date(p.published_at).getTime() > now;
            return (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <Link href={`/dashboard/admin/blog/${p.id}`} className="font-semibold underline">
                    {p.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                    /blog/{p.slug} · {blogAudienceLabel(p.audience)} · {readingMinutes(p.body_md)} min read
                    {p.author_name ? ` · ${p.author_name}` : ""} · edited {formatDateTime(p.updated_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="chip">
                    {p.status === "draft" ? "Draft" : scheduled ? `Scheduled ${formatDate(p.published_at!)}` : `Live since ${formatDate(p.published_at!)}`}
                  </span>
                  {p.status === "published" && !scheduled && (
                    <Link href={`/blog/${p.slug}`} target="_blank" className="text-sm font-semibold text-[var(--color-brand)] underline">
                      View ↗
                    </Link>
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
