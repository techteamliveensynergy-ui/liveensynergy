/**
 * Repository content (0145): items the team adds at Admin → Repository
 * content and shows on the Repository page (/dashboard/resources) to the user
 * types each item is for. Pure helpers only — safe in client components.
 *
 * An item has a title, description, optional formatted text (Markdown,
 * rendered with the blog's sanitised renderer) and any number of attachments:
 *   file  — a document/image in the private `repository` bucket
 *   embed — a YouTube or Vimeo player
 *   link  — any https address, opened in a new tab
 */

export type RepositoryAudience = "brand" | "artist" | "audience";
export type RepositorySection = "guides" | "policies";
export type RepositoryPartKind = "file" | "embed" | "link";
export type EmbedProvider = "youtube" | "vimeo";

export interface RepositoryPart {
  id: string;
  resource_id: string;
  position: number;
  kind: RepositoryPartKind;
  label: string | null;
  file_path: string | null;
  file_name: string | null;
  content_type: string | null;
  size_bytes: number | null;
  embed_provider: EmbedProvider | null;
  embed_url: string | null;
  link_url: string | null;
  created_at: string;
}

export interface RepositoryResource {
  id: string;
  title: string;
  description: string | null;
  section: RepositorySection;
  audiences: RepositoryAudience[];
  body_md: string | null;
  sort_order: number;
  status: "draft" | "published";
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  repository_resource_parts?: RepositoryPart[];
}

/** The private bucket repository files live in (0145). */
export const REPOSITORY_BUCKET = "repository";
/** The bucket's per-file limit (0145) — Supabase's free-plan ceiling. */
export const REPOSITORY_MAX_BYTES = 50 * 1024 * 1024;
export const REPOSITORY_UPLOAD_HINT =
  "PDF, Word, Excel, PowerPoint or images — up to 50 MB each. For videos, add a YouTube or Vimeo link instead.";

export const REPOSITORY_AUDIENCES: { value: RepositoryAudience; label: string }[] = [
  { value: "brand", label: "Brands" },
  { value: "artist", label: "Artists & organisers" },
  { value: "audience", label: "Audiences" },
];

export const REPOSITORY_SECTIONS: { value: RepositorySection; label: string }[] = [
  { value: "guides", label: "Guides & walkthroughs" },
  { value: "policies", label: "Policies & support" },
];

export const audienceLabel = (a: string) => REPOSITORY_AUDIENCES.find((x) => x.value === a)?.label ?? a;
export const sectionLabel = (s: string) => REPOSITORY_SECTIONS.find((x) => x.value === s)?.label ?? s;

export const isRepositoryAudience = (v: unknown): v is RepositoryAudience =>
  v === "brand" || v === "artist" || v === "audience";
export const isRepositorySection = (v: unknown): v is RepositorySection => v === "guides" || v === "policies";

/** The Repository audience a role sees: legacy `event` accounts are artists. */
export function repositoryAudienceForRole(role: string | null | undefined): RepositoryAudience | null {
  if (role === "brand") return "brand";
  if (role === "artist" || role === "event") return "artist";
  if (role === "audience") return "audience";
  return null;
}

/** Selected columns for an item with its attachments. */
export const REPOSITORY_SELECT = "*, repository_resource_parts(*)";

/** An item's attachments in display order. */
export function sortedParts(r: RepositoryResource): RepositoryPart[] {
  return [...(r.repository_resource_parts ?? [])].sort(
    (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
  );
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

/** Extensions an admin may upload: documents and images, never video. */
export const REPOSITORY_FILE_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
  "ppt",
  "pptx",
  "odt",
  "ods",
  "odp",
  "rtf",
  "txt",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
] as const;

export const REPOSITORY_FILE_ACCEPT = REPOSITORY_FILE_EXTENSIONS.map((e) => `.${e}`).join(",");

export function fileExtension(name: string | null | undefined): string {
  const n = (name ?? "").trim();
  const dot = n.lastIndexOf(".");
  return dot > 0 ? n.slice(dot + 1).toLowerCase() : "";
}

/** Why a file can't be added, or null when it can. Run in the browser and again on the server. */
export function repositoryFileError(name: string, type: string | null | undefined, size: number): string | null {
  if ((type ?? "").toLowerCase().startsWith("video/")) {
    return `“${name}” is a video — add videos as a YouTube or Vimeo link instead.`;
  }
  const ext = fileExtension(name);
  if (!(REPOSITORY_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
    return `“${name}” isn't a supported type. Use PDF, Word, Excel, PowerPoint, text or an image.`;
  }
  if (size > REPOSITORY_MAX_BYTES) {
    return `“${name}” is ${formatFileSize(size)} — the limit is 50 MB. For a longer video, use YouTube or Vimeo.`;
  }
  return null;
}

/** PDFs and images open in the browser; everything else downloads. */
export function opensInline(name: string | null | undefined, type: string | null | undefined): boolean {
  const t = (type ?? "").toLowerCase();
  if (t === "application/pdf" || /^image\/(png|jpe?g|gif|webp)$/.test(t)) return true;
  return ["pdf", "png", "jpg", "jpeg", "gif", "webp"].includes(fileExtension(name));
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null) return "";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${Number(mb.toFixed(mb < 10 ? 1 : 0))} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** A short label for a document type, e.g. "PDF", "Word". */
export function fileTypeLabel(name: string | null | undefined): string {
  const ext = fileExtension(name);
  if (ext === "pdf") return "PDF";
  if (ext === "doc" || ext === "docx" || ext === "odt" || ext === "rtf") return "Word";
  if (ext === "xls" || ext === "xlsx" || ext === "ods" || ext === "csv") return "Spreadsheet";
  if (ext === "ppt" || ext === "pptx" || ext === "odp") return "Slides";
  if (ext === "txt") return "Text";
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) return "Image";
  return ext ? ext.toUpperCase() : "File";
}

// ---------------------------------------------------------------------------
// Videos (YouTube / Vimeo) and links
// ---------------------------------------------------------------------------

export interface ParsedVideo {
  provider: EmbedProvider;
  /** The player URL that goes in the iframe. */
  embedUrl: string;
  /** The provider's own page, for the "Watch on …" fallback link. */
  watchUrl: string;
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/** "1m30s", "90", "90s", "1h2m3s" → seconds; null when unreadable. */
function parseStart(t: string | null): number | null {
  if (!t) return null;
  if (/^\d+$/.test(t)) return Number(t) || null;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  if (!m || (!m[1] && !m[2] && !m[3])) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) || null;
}

function toUrl(input: string): URL | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
}

function youtube(id: string, start: number | null): ParsedVideo {
  return {
    provider: "youtube",
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`,
    watchUrl: `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`,
  };
}

function vimeo(id: string, hash: string | null): ParsedVideo {
  return {
    provider: "vimeo",
    embedUrl: `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ""}`,
    watchUrl: `https://vimeo.com/${id}${hash ? `/${hash}` : ""}`,
  };
}

/**
 * A YouTube or Vimeo address (or a bare 11-character YouTube id) → its
 * player. Accepts youtube.com/watch?v=, youtu.be/, /shorts/, /embed/, /live/,
 * /v/, youtube-nocookie.com; vimeo.com/<id>, vimeo.com/<id>/<hash> (unlisted),
 * vimeo.com/channels|groups/…/<id>, player.vimeo.com/video/<id>?h=. Anything
 * else → null (the editor then saves it as a plain link).
 */
export function parseVideoUrl(input: string | null | undefined): ParsedVideo | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  if (YT_ID.test(raw)) return youtube(raw, null);
  const url = toUrl(raw);
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, "");
  const segs = url.pathname.split("/").filter(Boolean);
  const start = parseStart(url.searchParams.get("t") ?? url.searchParams.get("start"));

  if (host === "youtu.be") {
    return segs[0] && YT_ID.test(segs[0]) ? youtube(segs[0], start) : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (segs[0] === "watch") {
      const v = url.searchParams.get("v") ?? "";
      return YT_ID.test(v) ? youtube(v, start) : null;
    }
    if (["shorts", "embed", "live", "v"].includes(segs[0] ?? "") && segs[1] && YT_ID.test(segs[1])) {
      return youtube(segs[1], start);
    }
    return null;
  }
  if (host === "player.vimeo.com") {
    if (segs[0] === "video" && segs[1] && /^\d+$/.test(segs[1])) {
      const h = url.searchParams.get("h");
      return vimeo(segs[1], h && /^[0-9a-f]+$/i.test(h) ? h : null);
    }
    return null;
  }
  if (host === "vimeo.com") {
    // vimeo.com/<id>, vimeo.com/<id>/<hash>, vimeo.com/channels/x/<id>, vimeo.com/groups/x/videos/<id>
    const idx = segs.findIndex((s) => /^\d+$/.test(s));
    if (idx < 0) return null;
    const id = segs[idx];
    const next = segs[idx + 1];
    const qh = url.searchParams.get("h");
    const hash = next && /^[0-9a-f]+$/i.test(next) ? next : qh && /^[0-9a-f]+$/i.test(qh) ? qh : null;
    return vimeo(id, hash);
  }
  return null;
}

/** A stored player URL is only ever framed when it is one of these two players. */
const EMBED_RE =
  /^https:\/\/(www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}|player\.vimeo\.com\/video\/[0-9]+)(\?[A-Za-z0-9=&_-]*)?$/;
export const isAllowedEmbedUrl = (u: string | null | undefined): u is string => !!u && EMBED_RE.test(u);

/** The provider's own page for a stored player URL ("Watch on YouTube ↗"). */
export function watchUrlForEmbed(embedUrl: string): string | null {
  const yt = /youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{11})(?:\?start=(\d+))?/.exec(embedUrl);
  if (yt) return `https://www.youtube.com/watch?v=${yt[1]}${yt[2] ? `&t=${yt[2]}s` : ""}`;
  const vm = /player\.vimeo\.com\/video\/(\d+)(?:\?h=([0-9a-f]+))?/i.exec(embedUrl);
  if (vm) return `https://vimeo.com/${vm[1]}${vm[2] ? `/${vm[2]}` : ""}`;
  return null;
}

export const providerLabel = (p: string | null | undefined) => (p === "vimeo" ? "Vimeo" : "YouTube");

/**
 * Any web address → a normalised https URL, or an error. "example.com/x" gets
 * https:// added; http:// and other schemes are refused (the page would open
 * them in a new tab from a signed-in dashboard).
 */
export function normaliseLink(input: string | null | undefined): { url?: string; error?: string } {
  const raw = (input ?? "").trim();
  if (!raw) return { error: "Add the web address." };
  const url = toUrl(raw);
  if (!url || !url.hostname.includes(".")) return { error: `“${raw}” doesn't look like a web address.` };
  if (url.protocol !== "https:") return { error: `Use a secure https:// address (not “${url.protocol}//…”).` };
  if (url.username || url.password) return { error: "A web address can't include a username or password." };
  const out = url.toString();
  if (out.length > 2000) return { error: "That web address is too long." };
  return { url: out };
}

/** A short host for a link card, e.g. "docs.google.com". */
export function linkHost(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}
