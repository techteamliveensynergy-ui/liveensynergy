import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BLOG_AUDIENCES, BLOG_PUBLIC_COLUMNS, blogAudienceLabel, plainSummary, readingMinutes, type BlogPost } from "@/lib/blog";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Blog — live event partnerships, research and rewards",
  description:
    "Guides and insights on brand partnerships at live events, audience research, partnership ROI and getting rewarded for your opinion — from the Live·En·Synergy team.",
  alternates: { canonical: "/blog" },
};

/**
 * The public blog (0141). Published posts only (RLS hides drafts and
 * scheduled posts), newest first, filterable by who they're for.
 */
export default async function BlogIndex({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const sp = await searchParams;
  const audience = BLOG_AUDIENCES.some((a) => a.value === sp.for) ? sp.for : null;
  const supabase = await createClient();
  let q = supabase
    .from("blog_posts")
    .select(BLOG_PUBLIC_COLUMNS)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(60);
  if (audience && audience !== "all") q = q.in("audience", [audience, "all"]);
  const { data } = await q;
  const posts = (data ?? []) as BlogPost[];
  const [lead, ...rest] = posts;

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
      <p className="les-eyebrow">The Live·En·Synergy blog</p>
      <h1 className="les-poster mt-3 text-5xl text-[var(--color-ink)] md:text-7xl">Insights &amp; guides</h1>
      <p className="mt-4 max-w-2xl text-lg">
        How brands, artists and audiences get more out of live events — partnerships, audience research, discount
        rewards and what the numbers say.
      </p>

      <nav aria-label="Filter posts" className="mt-8 flex flex-wrap gap-2">
        {BLOG_AUDIENCES.map((a) => {
          const active = (audience ?? "all") === a.value;
          return (
            <Link
              key={a.value}
              href={a.value === "all" ? "/blog" : `/blog?for=${a.value}`}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                active
                  ? "border-[var(--color-les-lime)] bg-[var(--color-les-lime)] text-[var(--color-les-ink)]"
                  : "border-[var(--color-les-line)] text-[var(--color-les-cream)] hover:border-[var(--color-les-lime)]"
              }`}
            >
              {a.value === "all" ? "All posts" : `For ${a.label.toLowerCase()}`}
            </Link>
          );
        })}
      </nav>

      {posts.length === 0 ? (
        <p className="mt-16 rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-10 text-center">
          New articles are on their way — check back soon.
        </p>
      ) : (
        <>
          {lead && (
            <Link
              href={`/blog/${lead.slug}`}
              className="les-lift mt-12 grid overflow-hidden rounded-3xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] md:grid-cols-2"
            >
              {lead.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lead.cover_image_url} alt={lead.cover_image_alt ?? ""} className="h-64 w-full object-cover md:h-full" />
              ) : (
                <div aria-hidden className="h-48 bg-[var(--color-les-lime)]/15 md:h-full" />
              )}
              <div className="p-8 md:p-10">
                <PostMeta post={lead} />
                <h2 className="mt-3 text-3xl font-bold text-[var(--color-ink)] md:text-4xl">{lead.title}</h2>
                <p className="mt-3">{lead.excerpt || plainSummary(lead.body_md, 220)}</p>
                <span className="mt-6 inline-block font-semibold text-[var(--color-les-lime)]">Read the article →</span>
              </div>
            </Link>
          )}
          {rest.length > 0 && (
            <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/blog/${p.slug}`}
                    className="les-lift flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)]"
                  >
                    {p.cover_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.cover_image_url} alt={p.cover_image_alt ?? ""} className="h-44 w-full object-cover" loading="lazy" />
                    ) : (
                      <div aria-hidden className="h-2 bg-[var(--color-les-lime)]" />
                    )}
                    <div className="flex flex-1 flex-col p-6">
                      <PostMeta post={p} />
                      <h2 className="mt-2 text-xl font-bold text-[var(--color-ink)]">{p.title}</h2>
                      <p className="mt-2 flex-1 text-sm">{p.excerpt || plainSummary(p.body_md)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function PostMeta({ post }: { post: BlogPost }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-les-muted)]">
      {post.audience !== "all" ? `${blogAudienceLabel(post.audience)} · ` : ""}
      {post.published_at ? formatDate(post.published_at) : ""} · {readingMinutes(post.body_md)} min read
    </p>
  );
}
