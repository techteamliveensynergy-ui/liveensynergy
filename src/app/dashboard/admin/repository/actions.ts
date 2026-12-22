"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/profile";
import {
  isRepositoryAudience,
  isRepositorySection,
  normaliseLink,
  parseVideoUrl,
  repositoryFileError,
  type RepositoryPart,
} from "@/lib/repository";
import { removeRepositoryFiles, repositoryObjectInfo } from "@/lib/repository-storage";

export interface RepositoryItemState {
  error?: string;
}

/** One attachment as the editor sends it (hidden `parts_json`). */
interface DraftPart {
  part_id?: string;
  kind?: string;
  label?: string;
  file_path?: string;
  file_name?: string;
  content_type?: string;
  size_bytes?: number;
  url?: string;
}

const MAX_PARTS = 30;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const str = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s : null;
};

function revalidateRepository(itemId?: string) {
  revalidatePath("/dashboard/resources");
  revalidatePath("/dashboard/admin/repository");
  if (itemId) revalidatePath(`/dashboard/admin/repository/${itemId}`);
}

/**
 * Create or update a Repository item and its attachments (0145).
 * intent=draft saves (a published item stays published), intent=publish
 * shows it to its audiences, intent=unpublish hides it again.
 *
 * Documents were already uploaded from the browser to the `repository`
 * bucket; this checks each new one is in the caller's own folder and really
 * exists before recording it. A video address that isn't YouTube/Vimeo (or
 * can't be read) is kept as a link, so people can still open it.
 */
export async function saveRepositoryItem(_prev: RepositoryItemState, formData: FormData): Promise<RepositoryItemState> {
  const { supabase, userId } = await requireAdmin();
  const itemId = str(formData.get("item_id"));
  if (itemId && !UUID_RE.test(itemId)) return { error: "That item couldn't be found — reload the page." };
  const intent = String(formData.get("intent") ?? "draft");

  const title = str(formData.get("title"));
  if (!title) return { error: "Give the item a title." };
  if (title.length > 200) return { error: "The title can be at most 200 characters." };
  const description = str(formData.get("description"));
  if (description && description.length > 1000) return { error: "The description can be at most 1,000 characters." };
  const sectionRaw = String(formData.get("section") ?? "guides");
  if (!isRepositorySection(sectionRaw)) return { error: "Choose where it appears on the Repository page." };
  const audiences = [...new Set(formData.getAll("audiences").map(String))].filter(isRepositoryAudience);
  if (audiences.length === 0) return { error: "Tick at least one user type who should see it." };
  const body = String(formData.get("body_md") ?? "");
  if (body.length > 50000) return { error: "The text can be at most 50,000 characters." };
  const sortRaw = str(formData.get("sort_order"));
  const sortOrder = sortRaw ? Number(sortRaw) : 0;
  if (!Number.isInteger(sortOrder) || Math.abs(sortOrder) > 100000) return { error: "The order must be a whole number." };

  let drafts: DraftPart[];
  try {
    const parsed = JSON.parse(String(formData.get("parts_json") ?? "[]"));
    drafts = Array.isArray(parsed) ? (parsed as DraftPart[]) : [];
  } catch {
    return { error: "The attachments couldn't be read — reload the page and try again." };
  }
  if (drafts.length > MAX_PARTS) return { error: `An item can have at most ${MAX_PARTS} attachments.` };
  if (!body.trim() && drafts.length === 0) {
    return { error: "Add some text or at least one document, video or link." };
  }

  // The item's current attachments, to recognise kept ones and spot removed files.
  let oldParts: Pick<RepositoryPart, "id" | "file_path" | "file_name" | "content_type" | "size_bytes">[] = [];
  if (itemId) {
    const { data, error } = await supabase
      .from("repository_resource_parts")
      .select("id, file_path, file_name, content_type, size_bytes")
      .eq("resource_id", itemId);
    if (error) return { error: error.message };
    oldParts = (data ?? []) as typeof oldParts;
  }
  const oldById = new Map(oldParts.map((p) => [p.id, p]));
  const ownFolder = `${userId}/repository/`;

  const rows: Record<string, unknown>[] = [];
  let becameLinks = 0;
  for (const [position, d] of drafts.entries()) {
    const n = position + 1;
    const label = typeof d.label === "string" && d.label.trim() ? d.label.trim().slice(0, 200) : null;
    const existing = typeof d.part_id === "string" && oldById.has(d.part_id) ? oldById.get(d.part_id)! : null;
    const base = {
      id: existing?.id ?? crypto.randomUUID(),
      position,
      label,
      file_path: null as string | null,
      file_name: null as string | null,
      content_type: null as string | null,
      size_bytes: null as number | null,
      embed_provider: null as string | null,
      embed_url: null as string | null,
      link_url: null as string | null,
    };

    if (d.kind === "file") {
      const path = typeof d.file_path === "string" ? d.file_path : "";
      const name = (typeof d.file_name === "string" && d.file_name.trim()) || path.split("/").pop() || "document";
      if (!path) return { error: `Attachment ${n}: the document hasn't finished uploading.` };
      if (existing?.file_path === path) {
        // Unchanged document — keep what was recorded.
        rows.push({
          ...base,
          kind: "file",
          file_path: path,
          file_name: existing.file_name,
          content_type: existing.content_type,
          size_bytes: existing.size_bytes,
        });
        continue;
      }
      if (!path.startsWith(ownFolder) || !/^[0-9a-f-]{36}\/repository\/[^/]+$/i.test(path)) {
        return { error: `Attachment ${n}: that document isn't one you uploaded — add it again.` };
      }
      const info = await repositoryObjectInfo(supabase, path);
      if (!info) return { error: `Attachment ${n}: “${name}” didn't finish uploading — remove it and add it again.` };
      const type = info.mimetype ?? d.content_type ?? null;
      const size = info.size ?? (typeof d.size_bytes === "number" ? d.size_bytes : 0);
      const problem = repositoryFileError(name, type, size);
      if (problem) return { error: problem };
      rows.push({ ...base, kind: "file", file_path: path, file_name: name.slice(0, 255), content_type: type, size_bytes: size });
      continue;
    }

    if (d.kind === "video" || d.kind === "embed") {
      const video = parseVideoUrl(d.url);
      if (video) {
        rows.push({ ...base, kind: "embed", embed_provider: video.provider, embed_url: video.embedUrl });
        continue;
      }
      // Not a YouTube/Vimeo video we can play here — keep it as a link that opens in a new tab.
      const link = normaliseLink(d.url);
      if (link.error) return { error: `Attachment ${n}: ${link.error}` };
      rows.push({ ...base, kind: "link", link_url: link.url });
      becameLinks++;
      continue;
    }

    if (d.kind === "link") {
      const link = normaliseLink(d.url);
      if (link.error) return { error: `Attachment ${n}: ${link.error}` };
      rows.push({ ...base, kind: "link", link_url: link.url });
      continue;
    }

    return { error: `Attachment ${n} couldn't be read — remove it and add it again.` };
  }

  const item: Record<string, unknown> = {
    title,
    description,
    section: sectionRaw,
    audiences,
    body_md: body.trim() ? body : null,
    sort_order: sortOrder,
    updated_by: userId,
  };
  if (intent === "publish") item.status = "published";
  if (intent === "unpublish") item.status = "draft";

  const { data: saved, error: saveError } = itemId
    ? await supabase.from("repository_resources").update(item).eq("id", itemId).select("id").maybeSingle()
    : await supabase
        .from("repository_resources")
        .insert({ ...item, status: intent === "publish" ? "published" : "draft", created_by: userId })
        .select("id")
        .single();
  if (saveError) return { error: saveError.message };
  if (!saved) return { error: "That item couldn't be found — it may have been deleted." };
  const id = saved.id as string;

  // Attachments: write the new list, then drop the ones that were removed.
  if (rows.length > 0) {
    const { error } = await supabase
      .from("repository_resource_parts")
      .upsert(rows.map((r) => ({ ...r, resource_id: id })), { onConflict: "id" });
    if (error) {
      // A brand-new item without its attachments would be saved twice on retry.
      if (!itemId) await supabase.from("repository_resources").delete().eq("id", id);
      return { error: `The attachments couldn't be saved: ${error.message}` };
    }
  }
  const keptIds = new Set(rows.map((r) => r.id as string));
  const removed = oldParts.filter((p) => !keptIds.has(p.id));
  if (removed.length > 0) {
    const { error } = await supabase
      .from("repository_resource_parts")
      .delete()
      .in("id", removed.map((p) => p.id));
    if (error) return { error: `Saved, but removed attachments couldn't be cleared: ${error.message}` };
  }
  // Storage last, once the rows no longer point at them.
  const keptPaths = new Set(rows.map((r) => r.file_path as string | null).filter(Boolean));
  await removeRepositoryFiles(
    supabase,
    oldParts.map((p) => p.file_path).filter((p): p is string => !!p && !keptPaths.has(p)),
  );

  revalidateRepository(id);
  redirect(`/dashboard/admin/repository/${id}?saved=${encodeURIComponent(intent)}${becameLinks ? `&links=${becameLinks}` : ""}`);
}

/** Delete a Repository item, its attachments and their stored files. */
export async function deleteRepositoryItem(formData: FormData) {
  const { supabase } = await requireAdmin();
  const itemId = str(formData.get("item_id"));
  if (!itemId || !UUID_RE.test(itemId)) redirect("/dashboard/admin/repository");
  const { data: parts } = await supabase
    .from("repository_resource_parts")
    .select("file_path")
    .eq("resource_id", itemId);
  const { error } = await supabase.from("repository_resources").delete().eq("id", itemId);
  if (error) redirect(`/dashboard/admin/repository/${itemId}?error=delete`);
  await removeRepositoryFiles(
    supabase,
    ((parts ?? []) as { file_path: string | null }[]).map((p) => p.file_path).filter((p): p is string => !!p),
  );
  revalidateRepository(itemId);
  redirect("/dashboard/admin/repository?deleted=1");
}
