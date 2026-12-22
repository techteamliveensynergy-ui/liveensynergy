import Link from "next/link";
import { requireRole } from "@/lib/profile";
import { PageHeader } from "@/components/dashboard/ui";
import { RepositoryEditor } from "../RepositoryEditor";

export const metadata = { title: "New item · Repository content · Admin" };

export default async function NewRepositoryItemPage() {
  const { user } = await requireRole(["admin"]);
  return (
    <div>
      <Link href="/dashboard/admin/repository" className="mb-4 inline-block text-sm text-[var(--color-brand)]">
        ← Back to Repository content
      </Link>
      <PageHeader title="New Repository item" subtitle="Saved as a draft until you publish it." />
      <RepositoryEditor item={null} adminId={user.id} />
    </div>
  );
}
