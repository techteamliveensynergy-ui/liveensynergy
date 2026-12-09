import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/ui";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { BLOG_PUBLIC_COLUMNS, type BlogPost } from "@/lib/blog";
import { formatDateTime, ukLocalInputValue } from "@/lib/format";
import { BlogEditor } from "../BlogEditor";
import { deleteBlogPost } from "../actions";

export const metadata = { title: "Edit post · Blog · Admin" };

const SAVED: Record<string, string> = {
  publish: "Published — it's live on the site (or will be at the scheduled time).",
  draft: "Saved.",
  unpublish: "Unpublished — it's no longer on the site.",
};

export default async function EditBlogPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ postId: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireRole(["admin"]);
  const [{ postId }, sp] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data } = await supabase.from("blog_posts").select(BLOG_PUBLIC_COLUMNS).eq("id", postId).maybeSingle();
  if (!data) notFound();
  const post = data as BlogPost;

  return (
    <div>
      <Link href="/dashboard/admin/blog" className="mb-4 inline-block text-sm text-[var(--color-brand)]">
        ← Back to the blog
      </Link>
      <PageHeader
        title={post.title}
        subtitle={`${post.status === "published" ? "Published" : "Draft"} · last edited ${formatDateTime(post.updated_at)}`}
      />
      {sp.saved && SAVED[sp.saved] && (
        <p role="status" className="mb-4 rounded-xl bg-[var(--color-sage)]/60 px-4 py-3 text-sm text-[var(--color-olive-deep)]">
          {SAVED[sp.saved]}
        </p>
      )}
      <BlogEditor post={post} publishedAtLocal={ukLocalInputValue(post.published_at)} />
      <form action={deleteBlogPost} className="mt-10 border-t border-black/10 pt-6">
        <input type="hidden" name="post_id" value={post.id} />
        <ConfirmSubmit
          label="Delete this post"
          pendingLabel="Deleting…"
          title="Delete this post?"
          body={<>It disappears from the site and can&apos;t be brought back. To hide it for now, use Unpublish instead.</>}
          confirmLabel="Yes, delete it"
          danger
        />
      </form>
    </div>
  );
}
