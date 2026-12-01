import { Marked, type Tokens } from "marked";

/**
 * Renders a legal document (src/content/legal/*.ts, generated from the
 * client's .docx) to HTML with a table of contents.
 *
 * The content is ours, committed in the repo — never user input — so the HTML
 * goes straight into the page. Heading levels are shifted down one so the
 * page owns the only <h1>; the document's own title line is dropped.
 */

export type TocEntry = { id: string; text: string; level: 2 | 3 };
export type LegalDoc = { title: string; html: string; toc: TocEntry[]; version: string | null; updated: string | null };

const plain = (s: string) =>
  s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_\\]/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();

const slugify = (s: string) =>
  plain(s)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "section";

export function renderLegalDoc(md: string): LegalDoc {
  // Title = the first "# " line; drop it from the body.
  const titleMatch = md.match(/^# (.+)$/m);
  const title = titleMatch ? plain(titleMatch[1]) : "Terms of Service";
  const body = titleMatch ? md.replace(titleMatch[0], "") : md;
  const version = body.match(/\*\*Version:\*\*\s*([^\s*]+)/)?.[1] ?? null;
  const updated = body.match(/\*\*Last Updated:\*\*\s*([^\n*]+)/)?.[1]?.trim() ?? null;

  const toc: TocEntry[] = [];
  const used = new Map<string, number>();
  const idFor = (text: string) => {
    const base = slugify(text);
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    return n ? `${base}-${n + 1}` : base;
  };

  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Heading["tokens"]) => string } }, token: Tokens.Heading) {
        const level = Math.min(6, token.depth + 1);
        const id = idFor(token.text);
        // Parts and schedules (# / ##) and numbered clauses (###) go in the contents.
        if (token.depth <= 2) toc.push({ id, text: plain(token.text), level: 2 });
        else if (token.depth === 3) toc.push({ id, text: plain(token.text), level: 3 });
        return `<h${level} id="${id}">${this.parser.parseInline(token.tokens)}</h${level}>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Link["tokens"]) => string } }, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const external = /^https?:\/\//.test(token.href);
        return `<a href="${token.href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`;
      },
      table(this: unknown, token: Tokens.Table) {
        // Wide tables scroll inside their own box rather than the page.
        const head = token.header.map((c) => `<th>${marked.parseInline(c.text)}</th>`).join("");
        const rows = token.rows.map((r) => `<tr>${r.map((c) => `<td>${marked.parseInline(c.text)}</td>`).join("")}</tr>`).join("");
        return `<div class="legal-table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
      html(token: Tokens.HTML | Tokens.Tag) {
        // pandoc writes tables Markdown can't express (merged cells) as raw
        // HTML; give those the same scrolling box.
        return /^\s*<table/i.test(token.text) ? `<div class="legal-table">${token.text}</div>` : token.text;
      },
    },
  });

  const html = marked.parse(body, { async: false }) as string;
  return { title, html, toc, version, updated };
}
