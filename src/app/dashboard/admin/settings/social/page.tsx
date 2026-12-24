import { PageHeader } from "@/components/dashboard/ui";
import { requireRole } from "@/lib/profile";
import { toSocialLinks } from "@/lib/social-links";
import { createClient } from "@/lib/supabase/server";
import { SocialLinksForm } from "./SocialLinksForm";

export const metadata = { title: "Social links · Admin" };

export default async function SocialLinksPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_social_links").select("platform, url");

  return (
    <div>
      <PageHeader
        title="Social links"
        subtitle="The icons in the website footer. Leave a box empty to hide that icon."
      />
      {error ? (
        <p role="alert" className="card max-w-xl p-5 text-sm">
          Social links aren&apos;t set up in the database yet (migration 0148).
        </p>
      ) : (
        <SocialLinksForm links={toSocialLinks(data)} />
      )}
    </div>
  );
}
