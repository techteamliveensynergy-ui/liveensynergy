import { createClient } from "@/lib/supabase/server";
import { safeDownloadName } from "@/lib/storage";
import { REPOSITORY_BUCKET } from "@/lib/repository";

/**
 * Server-side helpers for the private `repository` bucket (0145). Files are
 * uploaded from the admin's browser (see RepositoryEditor) and stored as
 * `{adminId}/repository/{uuid}.{ext}`; the storage policies let admins and
 * the item's audience sign them, so these run in the caller's own session.
 */

type Client = Awaited<ReturnType<typeof createClient>>;

/** Signs a repository file. `downloadName` makes the link save under that name; leave it off to open inline. */
export async function signRepositoryFile(
  path: string | null | undefined,
  options: { downloadName?: string | null; supabase?: Client } = {},
): Promise<string | null> {
  if (!path) return null;
  const supabase = options.supabase ?? (await createClient());
  const download = "downloadName" in options && options.downloadName !== undefined
    ? safeDownloadName(options.downloadName, path)
    : undefined;
  const { data, error } = await supabase.storage
    .from(REPOSITORY_BUCKET)
    .createSignedUrl(path, 60 * 60, download ? { download } : undefined);
  if (error) return null;
  return data.signedUrl;
}

/** The stored object's size and type, or null when it isn't there. */
export async function repositoryObjectInfo(
  supabase: Client,
  path: string,
): Promise<{ size: number | null; mimetype: string | null } | null> {
  const slash = path.lastIndexOf("/");
  const folder = path.slice(0, slash);
  const name = path.slice(slash + 1);
  const { data, error } = await supabase.storage.from(REPOSITORY_BUCKET).list(folder, { search: name, limit: 10 });
  if (error || !data) return null;
  const obj = data.find((o) => o.name === name);
  if (!obj) return null;
  const meta = (obj.metadata ?? {}) as { size?: number; mimetype?: string };
  return { size: typeof meta.size === "number" ? meta.size : null, mimetype: meta.mimetype ?? null };
}

/** Best-effort delete of repository files (admin session). Never throws. */
export async function removeRepositoryFiles(supabase: Client, paths: string[]): Promise<void> {
  const list = paths.filter(Boolean);
  if (list.length === 0) return;
  const { error } = await supabase.storage.from(REPOSITORY_BUCKET).remove(list);
  if (error) console.error("[repository] remove failed", list, error.message);
}
