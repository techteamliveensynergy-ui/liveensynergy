import Link from "next/link";
import { requireRole } from "@/lib/profile";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { formatDateTime } from "@/lib/format";
import { REPOSITORY_SELECT, audienceLabel, sectionLabel, sortedParts, type RepositoryResource } from "@/lib/repository";

export const metadata = { title: "Repository content · Admin" };

/** Admin → Repository content (0145): every item, drafts included. */
export default async function AdminRepositoryPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { supabase } = await requireRole(["admin"]);
  const sp = await searchParams;
  const { data, error } = await supabase
    .from("repository_resources")
    .select(REPOSITORY_SELECT)
    .order("section")
    .order("sort_order")
    .order("created_at", { ascending: false });
  const items = (data ?? []) as RepositoryResource[];

  return (
    <div>
      <PageHeader
        title="Repository content"
        subtitle="Guides, documents, videos and links shown on the Repository page — each only to the user types you tick."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/resources" className="btn btn-ghost">
              View Repository
            </Link>
            <Link href="/dashboard/admin/repository/new" className="btn btn-primary">
              + New item
            </Link>
          </div>
        }
      />
      {sp.deleted && (
        <p role="status" className="mb-4 rounded-xl bg-[var(--color-sage)]/60 px-4 py-3 text-sm text-[var(--color-olive-deep)]">
          Item deleted.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          Repository content couldn&apos;t be loaded ({error.message}). Has migration 0145 been applied?
        </p>
      )}
      {items.length === 0 ? (
        <EmptyState
          icon="🗂️"
          title="Nothing in the Repository yet"
          body="Add a guide, policy document, walkthrough video or useful link, and choose which user types see it."
          cta={{ href: "/dashboard/admin/repository/new", label: "Add an item" }}
        />
      ) : (
        <div className="card divide-y divide-black/10">
          {items.map((r) => {
            const parts = sortedParts(r);
            const counts = [
              ["document", parts.filter((p) => p.kind === "file").length],
              ["video", parts.filter((p) => p.kind === "embed").length],
              ["link", parts.filter((p) => p.kind === "link").length],
            ] as const;
            const summary = [
              r.body_md ? "text" : null,
              ...counts.filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}${n === 1 ? "" : "s"}`),
            ].filter(Boolean);
            return (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <Link href={`/dashboard/admin/repository/${r.id}`} className="font-semibold underline">
                    {r.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                    {sectionLabel(r.section)} · {summary.join(", ") || "empty"} · order {r.sort_order} · edited {formatDateTime(r.updated_at)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {r.audiences.map((a) => (
                      <span key={a} className="chip text-[11px]">
                        {audienceLabel(a)}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="chip">{r.status === "published" ? "Published" : "Draft"}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
