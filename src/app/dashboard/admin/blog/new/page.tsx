import Link from "next/link";
import { requireRole } from "@/lib/profile";
import { PageHeader } from "@/components/dashboard/ui";
import { BlogEditor } from "../BlogEditor";

export const metadata = { title: "New post · Blog · Admin" };

export default async function NewBlogPostPage() {
  await requireRole(["admin"]);
  return (
    <div>
      <Link href="/dashboard/admin/blog" className="mb-4 inline-block text-sm text-[var(--color-brand)]">
        ← Back to the blog
      </Link>
      <PageHeader title="New post" subtitle="Saved as a draft until you publish it." />
      <BlogEditor post={null} publishedAtLocal="" />
    </div>
  );
}
