"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Field } from "@/components/ui/Field";
import { FileDrop } from "@/components/ui/FileDrop";
import { IMAGE_HINT } from "@/lib/upload-limits";
import { BLOG_AUDIENCES, readingMinutes, renderBlogMarkdown, slugify, type BlogPost } from "@/lib/blog";
import { saveBlogPost, type BlogPostState } from "./actions";

const MD_HELP = [
  ["## Heading", "a section heading (shows in the article's contents)"],
  ["**bold**  *italic*", "emphasis"],
  ["- item", "a bullet list (1. for numbered)"],
  ["[text](https://…)", "a link"],
  ["![description](https://…/image.jpg)", "an image"],
  ["> quote", "a pull quote"],
] as const;

/**
 * Write or edit a blog post (0141). Markdown with a live preview — what you
 * see in Preview is what the site shows. "Save draft" keeps it hidden;
 * "Publish" makes it live (or at the scheduled time); a published post can be
 * taken down again.
 */
export function BlogEditor({ post, publishedAtLocal }: { post: BlogPost | null; publishedAtLocal: string }) {
  const [state, action] = useActionState<BlogPostState, FormData>(saveBlogPost, {});
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [body, setBody] = useState(post?.body_md ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [seoTitle, setSeoTitle] = useState(post?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(post?.seo_description ?? "");
  const preview = useMemo(() => (tab === "preview" ? renderBlogMarkdown(body).html : ""), [tab, body]);
  const effectiveSlug = slugTouched ? slug : slugify(title || "");
  const published = post?.status === "published";

  return (
    <form action={action} className="space-y-6">
      {post && <input type="hidden" name="post_id" value={post.id} />}
      {state.error && (
        <p role="alert" className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          {state.error}
        </p>
      )}

      <section className="card space-y-4 p-6">
        <Field label="Title" htmlFor="title" required>
          <input
            id="title"
            name="title"
            className="input text-lg"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. How brands measure the return on a live-event partnership"
          />
        </Field>
        <Field
          label="Web address"
          htmlFor="slug"
          hint={`The post's link: /blog/${effectiveSlug || "…"}. Made from the title; change it only before publishing — changing it later breaks links people have shared.`}
        >
          <input
            id="slug"
            name="slug"
            className="input font-mono text-sm"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
        </Field>
        <Field
          label="Summary"
          htmlFor="excerpt"
          hint="One or two sentences shown on the blog page and under the title. Up to 500 characters."
        >
          <textarea id="excerpt" name="excerpt" rows={2} maxLength={500} className="textarea" defaultValue={post?.excerpt ?? ""} />
        </Field>
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-full border border-[var(--color-les-line)] p-1 text-sm">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 font-semibold capitalize ${tab === t ? "bg-[var(--color-brand)] text-[var(--color-les-ink)]" : ""}`}
              >
                {t}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--color-ink-soft)]">
            {body.trim() ? `${body.trim().split(/\s+/).length.toLocaleString("en-GB")} words · ${readingMinutes(body)} min read` : "No text yet"}
          </p>
        </div>
        <textarea
          name="body_md"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={22}
          className={`textarea mt-4 font-mono text-sm leading-relaxed ${tab === "write" ? "" : "hidden"}`}
          placeholder={"Start writing…\n\n## A section heading\n\nA paragraph of text."}
        />
        {tab === "preview" && (
          <div className="mt-4 rounded-2xl bg-[var(--color-les-ink)] p-6">
            <h1 className="mb-6 text-3xl font-bold text-[var(--color-les-cream)]">{title || "Untitled"}</h1>
            {/* Same renderer as the public page; raw HTML is escaped. */}
            <div className="blog-prose" dangerouslySetInnerHTML={{ __html: preview || "<p>Nothing to preview yet.</p>" }} />
          </div>
        )}
        <details className="mt-3 text-xs text-[var(--color-ink-soft)]">
          <summary className="cursor-pointer">Formatting help</summary>
          <ul className="mt-2 space-y-1">
            {MD_HELP.map(([code, what]) => (
              <li key={code}>
                <code className="rounded bg-[var(--color-mist)] px-1">{code}</code> — {what}
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="card grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Cover image" htmlFor="cover_image" hint="Shown on the blog page, at the top of the article and when the link is shared.">
            <FileDrop name="cover_image" hint={IMAGE_HINT} currentUrl={post?.cover_image_url ?? null} label="Drag a cover image here, or click to browse" />
          </Field>
          {post?.cover_image_url && (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" name="remove_cover" /> Remove the cover image
            </label>
          )}
        </div>
        <Field label="Cover image description" htmlFor="cover_image_alt" hint="For screen readers and search engines, e.g. “Crowd at an outdoor festival stage”.">
          <input id="cover_image_alt" name="cover_image_alt" className="input" maxLength={200} defaultValue={post?.cover_image_alt ?? ""} />
        </Field>
        <Field label="Author" htmlFor="author_name" hint="Leave blank to show “Live·En·Synergy”.">
          <input id="author_name" name="author_name" className="input" maxLength={100} defaultValue={post?.author_name ?? ""} />
        </Field>
        <Field label="Mostly for" htmlFor="audience" hint="Used for the filters on the blog page.">
          <select id="audience" name="audience" className="select" defaultValue={post?.audience ?? "all"}>
            {BLOG_AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tags" htmlFor="tags" hint="Comma-separated, e.g. sponsorship, festivals, ROI.">
          <input id="tags" name="tags" className="input" defaultValue={(post?.tags ?? []).join(", ")} />
        </Field>
      </section>

      <section className="card grid gap-4 p-6">
        <div>
          <h2 className="font-semibold">Search engines</h2>
          <p className="text-sm text-[var(--color-ink-soft)]">Optional — the title and summary are used when these are blank.</p>
        </div>
        <Field label={`Search title (${seoTitle.length}/70)`} htmlFor="seo_title">
          <input id="seo_title" name="seo_title" className="input" maxLength={70} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
        </Field>
        <Field label={`Search description (${seoDescription.length}/170)`} htmlFor="seo_description">
          <textarea
            id="seo_description"
            name="seo_description"
            rows={2}
            maxLength={170}
            className="textarea"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
          />
        </Field>
        <div className="rounded-xl border border-[var(--color-les-line)] p-4 text-sm">
          <p className="text-xs text-[var(--color-ink-soft)]">How it may look in Google</p>
          <p className="mt-1 text-[#8ab4f8]">{seoTitle || title || "Post title"}</p>
          <p className="text-xs text-[var(--color-olive-deep)]">…/blog/{effectiveSlug || "post"}</p>
          <p className="mt-1 text-[var(--color-ink-soft)]">{seoDescription || "The summary appears here."}</p>
        </div>
        <Field
          label="Publish time (UK)"
          htmlFor="published_at"
          hint="Leave blank to go live as soon as you press Publish. A future time schedules it."
        >
          <input id="published_at" name="published_at" type="datetime-local" className="input w-auto" defaultValue={publishedAtLocal} />
        </Field>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton intent="publish" className="btn btn-primary">
          {published ? "Update published post" : "Publish"}
        </SubmitButton>
        <SubmitButton intent="draft" className="btn btn-ghost">
          {published ? "Save (stays published)" : "Save draft"}
        </SubmitButton>
        {published && (
          <SubmitButton intent="unpublish" className="btn btn-ghost">
            Unpublish
          </SubmitButton>
        )}
        {published && post && (
          <Link href={`/blog/${post.slug}`} target="_blank" className="text-sm font-semibold text-[var(--color-brand)] underline">
            View on the site ↗
          </Link>
        )}
      </div>
    </form>
  );
}

function SubmitButton({ intent, className, children }: { intent: string; className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="intent" value={intent} className={className} disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}
