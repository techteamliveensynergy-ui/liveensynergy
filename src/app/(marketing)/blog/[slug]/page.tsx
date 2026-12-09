import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { BLOG_PUBLIC_COLUMNS, blogAudienceLabel, plainSummary, readingMinutes, renderBlogMarkdown, type BlogPost } from "@/lib/blog";
import { formatDate } from "@/lib/format";
import { FinalCta } from "@/components/site/FinalCta";

/** One published post (RLS: drafts and scheduled posts read as not found). */
const loadPost = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("blog_posts")
    .select(BLOG_PUBLIC_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  return (data ?? null) as BlogPost | null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  const description = post.seo_description || post.excerpt || plainSummary(post.body_md);
  return {
    title: post.seo_title || post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seo_title || post.title,
      description,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      images: post.cover_image_url ? [{ url: post.cover_image_url, alt: post.cover_image_alt ?? post.title }] : undefined,
    },
    twitter: { card: post.cover_image_url ? "summary_large_image" : "summary", title: post.seo_title || post.title, description },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();
  const { html, headings } = renderBlogMarkdown(post.body_md);
  const minutes = readingMinutes(post.body_md);

  // Article structured data: helps Google and AI answer engines understand
  // who wrote it, when, and what it's about (Daily Standup 9 Dec: SEO).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seo_description || post.excerpt || plainSummary(post.body_md),
    datePublished: post.published_at,
    dateModified: post.updated_at,
    image: post.cover_image_url ?? undefined,
    author: { "@type": post.author_name ? "Person" : "Organization", name: post.author_name || "Live·En·Synergy" },
    publisher: { "@type": "Organization", name: "Live·En·Synergy" },
    keywords: post.tags.join(", ") || undefined,
  };

  return (
    <>
    <article className="mx-auto max-w-[1200px] px-5 py-14 md:px-10 md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/blog" className="text-sm font-semibold text-[var(--color-les-lime)]">
        ← All articles
      </Link>
      <header className="mx-auto mt-8 max-w-3xl">
        <p className="les-eyebrow">
          {post.audience !== "all" ? `For ${blogAudienceLabel(post.audience).toLowerCase()}` : "Insights"}
        </p>
        <h1 className="mt-3 text-4xl font-bold leading-tight text-[var(--color-ink)] md:text-6xl">{post.title}</h1>
        {post.excerpt && <p className="mt-5 text-xl">{post.excerpt}</p>}
        <p className="mt-5 text-sm text-[var(--color-les-muted)]">
          {post.author_name ? `${post.author_name} · ` : ""}
          {post.published_at ? formatDate(post.published_at) : ""} · {minutes} min read
        </p>
      </header>
      {post.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.cover_image_url}
          alt={post.cover_image_alt ?? ""}
          className="mx-auto mt-10 max-h-[520px] w-full max-w-5xl rounded-3xl object-cover"
        />
      )}
      <div className="mx-auto mt-12 grid max-w-5xl gap-12 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="blog-prose" dangerouslySetInnerHTML={{ __html: html }} />
        {headings.length >= 3 && (
          <nav aria-label="In this article" className="hidden lg:block">
            <div className="sticky top-28">
              <p className="les-eyebrow">In this article</p>
              <ul className="mt-3 space-y-2 text-sm">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="hover:text-[var(--color-les-lime)]">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
      </div>
      {post.tags.length > 0 && (
        <ul className="mx-auto mt-12 flex max-w-5xl flex-wrap gap-2">
          {post.tags.map((t) => (
            <li key={t} className="chip">
              {t}
            </li>
          ))}
        </ul>
      )}
    </article>
    <FinalCta />
    </>
  );
}
