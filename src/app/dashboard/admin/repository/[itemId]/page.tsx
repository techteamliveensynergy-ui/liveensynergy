import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { PageHeader } from "@/components/dashboard/ui";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { formatDateTime } from "@/lib/format";
import { REPOSITORY_SELECT, audienceLabel, type RepositoryResource } from "@/lib/repository";
import { RepositoryEditor } from "../RepositoryEditor";
import { deleteRepositoryItem } from "../actions";

export const metadata = { title: "Edit item · Repository content · Admin" };

const SAVED: Record<string, string> = {
  publish: "Published — it's on the Repository page for the user types you ticked.",
  draft: "Saved.",
  unpublish: "Unpublished — nobody but admins can see it now.",
};

export default async function EditRepositoryItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ itemId: string }>;
  searchParams: Promise<{ saved?: string; links?: string; error?: string }>;
}) {
  const { supabase, user } = await requireRole(["admin"]);
  const [{ itemId }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) notFound();
  const { data } = await supabase.from("repository_resources").select(REPOSITORY_SELECT).eq("id", itemId).maybeSingle();
  if (!data) notFound();
  const item = data as RepositoryResource;
  const links = Number(sp.links ?? 0);

  return (
    <div>
      <Link href="/dashboard/admin/repository" className="mb-4 inline-block text-sm text-[var(--color-brand)]">
        ← Back to Repository content
      </Link>
      <PageHeader
        title={item.title}
        subtitle={`${item.status === "published" ? "Published" : "Draft"} · for ${item.audiences.map(audienceLabel).join(", ")} · last edited ${formatDateTime(item.updated_at)}`}
        action={
          <Link href="/dashboard/resources" className="btn btn-ghost">
            View Repository
          </Link>
        }
      />
      {sp.saved && SAVED[sp.saved] && (
        <p role="status" className="mb-4 rounded-xl bg-[var(--color-sage)]/60 px-4 py-3 text-sm text-[var(--color-olive-deep)]">
          {SAVED[sp.saved]}
          {links > 0 &&
            ` ${links === 1 ? "One video address wasn't" : `${links} video addresses weren't`} YouTube or Vimeo videos we can play here, so ${links === 1 ? "it was" : "they were"} saved as a link that opens in a new tab.`}
        </p>
      )}
      {sp.error === "delete" && (
        <p role="alert" className="mb-4 rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          The item couldn&apos;t be deleted — try again.
        </p>
      )}
      <RepositoryEditor key={item.updated_at} item={item} adminId={user.id} />
      <form action={deleteRepositoryItem} className="mt-10 border-t border-black/10 pt-6">
        <input type="hidden" name="item_id" value={item.id} />
        <ConfirmSubmit
          label="Delete this item"
          pendingLabel="Deleting…"
          title="Delete this item?"
          body={<>It disappears from everyone&apos;s Repository and its uploaded documents are deleted. This can&apos;t be undone. To hide it for now, use Unpublish instead.</>}
          confirmLabel="Yes, delete it"
          danger
        />
      </form>
    </div>
  );
}
