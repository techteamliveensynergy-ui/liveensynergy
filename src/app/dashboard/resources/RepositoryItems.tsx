import Link from "next/link";
import { renderBlogMarkdown } from "@/lib/blog";
import {
  audienceLabel,
  fileTypeLabel,
  formatFileSize,
  isAllowedEmbedUrl,
  linkHost,
  providerLabel,
  sortedParts,
  watchUrlForEmbed,
  type RepositoryPart,
  type RepositoryResource,
} from "@/lib/repository";

/** Signed links for a document: `open` (inline, PDFs/images) and `download`. */
export type FileLinks = Map<string, { open: string | null; download: string | null }>;

/** Long text folds away behind "Read more" so the page stays scannable. */
const LONG_TEXT_CHARS = 900;

/**
 * The team's Repository items (0145) for one section. RLS has already limited
 * the rows to the caller's user type; an admin sees every published item,
 * each labelled with who it's for.
 */
export function RepositoryItems({
  items,
  links,
  showAudiences,
}: {
  items: RepositoryResource[];
  links: FileLinks;
  showAudiences: boolean;
}) {
  return (
    <div className="space-y-4">
      {items.map((r) => (
        <article key={r.id} className="card p-5">
          <h3 className="font-semibold text-[var(--color-ink)]">{r.title}</h3>
          {showAudiences && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {r.audiences.map((a) => (
                <span key={a} className="chip text-[11px]">
                  {audienceLabel(a)}
                </span>
              ))}
            </div>
          )}
          {r.description && <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{r.description}</p>}
          {r.body_md && <ItemText md={r.body_md} />}
          <Parts parts={sortedParts(r)} links={links} />
        </article>
      ))}
    </div>
  );
}

function ItemText({ md }: { md: string }) {
  // Same sanitised renderer as the blog: raw HTML is escaped, links are vetted.
  const { html } = renderBlogMarkdown(md);
  const prose = <div className="blog-prose repository-prose mt-3" dangerouslySetInnerHTML={{ __html: html }} />;
  if (md.length <= LONG_TEXT_CHARS) return prose;
  return (
    <details className="group mt-3">
      <summary className="cursor-pointer text-sm font-semibold text-[var(--color-brand)]">
        <span className="group-open:hidden">Read more</span>
        <span className="hidden group-open:inline">Show less</span>
      </summary>
      {prose}
    </details>
  );
}

function Parts({ parts, links }: { parts: RepositoryPart[]; links: FileLinks }) {
  if (parts.length === 0) return null;
  return (
    <ul className="mt-4 space-y-3">
      {parts.map((p) => (
        <li key={p.id}>
          {p.kind === "embed" ? <Video part={p} /> : p.kind === "file" ? <Doc part={p} links={links.get(p.id)} /> : <WebLink part={p} />}
        </li>
      ))}
    </ul>
  );
}

function Video({ part }: { part: RepositoryPart }) {
  const watch = part.embed_url ? watchUrlForEmbed(part.embed_url) : null;
  const title = part.label || `${providerLabel(part.embed_provider)} video`;
  if (!isAllowedEmbedUrl(part.embed_url)) {
    return watch ? <WebLink part={{ ...part, link_url: watch }} /> : null;
  }
  return (
    <figure>
      {part.label && <figcaption className="mb-2 text-sm font-medium text-[var(--color-ink)]">{part.label}</figcaption>}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          src={part.embed_url}
          title={title}
          loading="lazy"
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      {watch && (
        <a href={watch} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block text-xs text-[var(--color-ink-soft)] underline">
          Watch on {providerLabel(part.embed_provider)} ↗<span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </figure>
  );
}

function Doc({ part, links }: { part: RepositoryPart; links?: { open: string | null; download: string | null } }) {
  const name = part.label || part.file_name || "Document";
  const open = links?.open ?? links?.download ?? null;
  const download = links?.download ?? null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-les-line)] px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--color-ink)]">📄 {name}</p>
        <p className="text-xs text-[var(--color-ink-soft)]">
          {fileTypeLabel(part.file_name)}
          {part.size_bytes ? ` · ${formatFileSize(part.size_bytes)}` : ""}
          {part.label && part.file_name ? ` · ${part.file_name}` : ""}
        </p>
      </div>
      {open || download ? (
        <div className="flex flex-wrap gap-2">
          {open && (
            <a href={open} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-xs">
              Open ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {download && (
            <a href={download} className="btn btn-ghost text-xs">
              Download
            </a>
          )}
        </div>
      ) : (
        <span className="text-xs text-[var(--color-accent)]">
          File unavailable —{" "}
          <Link href="/dashboard/feedback" className="underline">
            tell the team
          </Link>
        </span>
      )}
    </div>
  );
}

function WebLink({ part }: { part: RepositoryPart }) {
  if (!part.link_url) return null;
  return (
    <a
      href={part.link_url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-les-line)] px-4 py-3 transition hover:-translate-y-0.5"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-[var(--color-ink)]">🔗 {part.label || linkHost(part.link_url)}</span>
        <span className="block truncate text-xs text-[var(--color-ink-soft)]">{linkHost(part.link_url)}</span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-[var(--color-brand-dark)]">
        Open ↗<span className="sr-only"> (opens in a new tab)</span>
      </span>
    </a>
  );
}
