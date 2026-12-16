import { Marked, type Tokens } from "marked";

/**
 * The public blog (0141): posts written by admins in Admin → Blog, shown at
 * /blog and /blog/<slug>. Plain text and Markdown only — raw HTML in a post is
 * escaped, so a pasted snippet can't inject scripts or break the page.
 */

export type BlogAudience = "all" | "brands" | "artists" | "audience";

export const BLOG_AUDIENCES: { value: BlogAudience; label: string }[] = [
  { value: "all", label: "Everyone" },
  { value: "brands", label: "Brands" },
  { value: "artists", label: "Artists & organisers" },
  { value: "audience", label: "Audiences" },
];

export const blogAudienceLabel = (a: string) => BLOG_AUDIENCES.find((x) => x.value === a)?.label ?? "Everyone";

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body_md: string;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  author_name: string | null;
  audience: BlogAudience;
  tags: string[];
  seo_title: string | null;
  seo_description: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Columns the public pages read. */
export const BLOG_PUBLIC_COLUMNS =
  "id, slug, title, excerpt, body_md, cover_image_url, cover_image_alt, author_name, audience, tags, seo_title, seo_description, status, published_at, created_at, updated_at";

/** "How brands measure event ROI!" → "how-brands-measure-event-roi" */
export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100)
      .replace(/-+$/g, "") || "post"
  );
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Minutes to read at ~220 words a minute, at least 1. */
export function readingMinutes(md: string): number {
  const words = md.replace(/[#>*_`[\]()!-]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** A plain-text summary for cards and meta descriptions when no excerpt is set. */
export function plainSummary(md: string, max = 160): string {
  const text = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const safeHref = (href: string) => (/^(https?:|mailto:|\/|#)/i.test(href.trim()) ? href.trim() : "#");

export interface BlogHeading {
  id: string;
  text: string;
}

/** Markdown → HTML for a post, plus its h2 headings for a contents list. */
export function renderBlogMarkdown(md: string): { html: string; headings: BlogHeading[] } {
  const headings: BlogHeading[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      // Raw HTML is shown as text, never run.
      html(token: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(token.text);
      },
      heading(this: { parser: { parseInline: (t: Tokens.Heading["tokens"]) => string } }, token: Tokens.Heading) {
        // The page owns the only <h1>; a "# " in the body becomes an h2.
        const level = Math.min(6, Math.max(2, token.depth));
        const base = slugify(token.text);
        const n = used.get(base) ?? 0;
        used.set(base, n + 1);
        const id = n ? `${base}-${n + 1}` : base;
        if (level === 2) headings.push({ id, text: token.text.replace(/[*_`]/g, "") });
        return `<h${level} id="${id}">${this.parser.parseInline(token.tokens)}</h${level}>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Link["tokens"]) => string } }, token: Tokens.Link) {
        const href = safeHref(token.href);
        const external = /^https?:\/\//i.test(href);
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";
        return `<a href="${escapeHtml(href)}"${title}${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${this.parser.parseInline(token.tokens)}</a>`;
      },
      image(token: Tokens.Image) {
        const src = safeHref(token.href);
        if (src === "#") return "";
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(token.text ?? "")}" loading="lazy" />`;
      },
    },
  });
  const html = marked.parse(md ?? "", { async: false }) as string;
  return { html, headings };
}
