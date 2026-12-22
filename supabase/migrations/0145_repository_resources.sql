-- =============================================================================
-- 0145 — Repository content, managed by the team (client, 18 Dec 2026: "admin
-- should be able to add files, YouTube videos, PDFs, texts to it based on user
-- types, and users should be able to view them — only related to them"; then
-- "just upload docs and embed links of videos - youtube and vimeo or any
-- links", "if not embeddable it will open/download for the user" and "allow
-- multiple links / docs").
--
-- The Repository page (/dashboard/resources) showed four hard-coded "Coming
-- soon" guide cards. Admins now add the real items at Admin → Repository
-- content. An item (`repository_resources`) has a title, description, optional
-- formatted text (Markdown), a section and the user types it is for
-- (brand / artist / audience — legacy `event` accounts count as artists). It
-- holds any number of attachments (`repository_resource_parts`), each one of:
--   file  — a document or image (PDF, Word, Excel, PowerPoint, JPG/PNG…; never
--           video) in the private `repository` bucket ({admin}/repository/…),
--           uploaded straight from the admin's browser (up to 50 MB — Vercel
--           refuses request bodies over ~4.5 MB, so it can't go through a
--           server action)
--   embed — a YouTube or Vimeo video, stored as its normalised player URL
--   link  — any https address, opened in a new tab (also what a video
--           address that can't be embedded is saved as)
-- "Body or at least one attachment" is enforced by the save action.
--
-- RLS: admins read and write everything; a signed-in user reads a published
-- item (and its attachments) only when their own role is one of its
-- audiences. The storage policies let the same people open its files.
-- Additive and re-runnable.
-- =============================================================================

create table if not exists public.repository_resources (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  description text check (description is null or char_length(description) <= 1000),
  -- Which section of the Repository page it sits in.
  section     text not null default 'guides' check (section in ('guides', 'policies')),
  audiences   text[] not null
                check (cardinality(audiences) >= 1
                       and audiences <@ array['brand', 'artist', 'audience']::text[]),
  body_md     text check (body_md is null or char_length(body_md) <= 50000),
  sort_order  integer not null default 0,
  status      text not null default 'draft' check (status in ('draft', 'published')),
  created_by  uuid references public.profiles (id) on delete set null,
  updated_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists repository_resources_list_idx
  on public.repository_resources (section, sort_order, created_at desc);

create table if not exists public.repository_resource_parts (
  id             uuid primary key default gen_random_uuid(),
  resource_id    uuid not null references public.repository_resources (id) on delete cascade,
  position       integer not null default 0,
  kind           text not null check (kind in ('file', 'embed', 'link')),
  label          text check (label is null or char_length(label) <= 200),
  file_path      text,
  file_name      text check (file_name is null or char_length(file_name) <= 255),
  content_type   text,
  size_bytes     bigint check (size_bytes is null or size_bytes between 0 and 52428800),
  -- embed: the provider's own player URL, built in code from what the admin
  -- pasted (src/lib/repository.ts); only these two players can ever be framed.
  embed_provider text check (embed_provider is null or embed_provider in ('youtube', 'vimeo')),
  embed_url      text check (embed_url is null or (
                   char_length(embed_url) <= 500
                   and embed_url ~ '^https://(www\.youtube-nocookie\.com/embed/[A-Za-z0-9_-]{11}|player\.vimeo\.com/video/[0-9]+)([?][A-Za-z0-9=&_-]*)?$')),
  link_url       text check (link_url is null or (char_length(link_url) <= 2000 and link_url ~* '^https://[^/[:space:]]+')),
  created_at     timestamptz not null default now(),
  -- Each kind carries its own content.
  constraint repository_parts_file_ck check (kind <> 'file' or (
    file_path is not null
    and file_path ~ '^[0-9a-f-]{36}/repository/[^/]+$'
    and coalesce(content_type, '') not like 'video/%')),
  constraint repository_parts_embed_ck check (kind <> 'embed' or (embed_url is not null and embed_provider is not null)),
  constraint repository_parts_link_ck  check (kind <> 'link' or link_url is not null)
);
create index if not exists repository_resource_parts_resource_idx
  on public.repository_resource_parts (resource_id, position);
create index if not exists repository_resource_parts_file_idx
  on public.repository_resource_parts (file_path) where file_path is not null;

create or replace function public.repository_resources_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists repository_resources_touch on public.repository_resources;
create trigger repository_resources_touch
  before update on public.repository_resources
  for each row execute function public.repository_resources_touch();

-- The caller's Repository audience: brand, artist (incl. legacy event) or
-- audience; null for admins and the signed-out.
create or replace function public.repository_audience()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case p.role::text
           when 'brand' then 'brand'
           when 'artist' then 'artist'
           when 'event' then 'artist'
           when 'audience' then 'audience'
         end
    from public.profiles p
   where p.id = auth.uid()
$$;
revoke all on function public.repository_audience() from public, anon;
grant execute on function public.repository_audience() to authenticated;

alter table public.repository_resources enable row level security;
alter table public.repository_resource_parts enable row level security;

drop policy if exists "repository_resources: admin all" on public.repository_resources;
create policy "repository_resources: admin all" on public.repository_resources
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "repository_resources: audience read" on public.repository_resources;
create policy "repository_resources: audience read" on public.repository_resources
  for select to authenticated using (
    status = 'published'
    and public.repository_audience() = any (audiences));

drop policy if exists "repository_resource_parts: admin all" on public.repository_resource_parts;
create policy "repository_resource_parts: admin all" on public.repository_resource_parts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "repository_resource_parts: audience read" on public.repository_resource_parts;
create policy "repository_resource_parts: audience read" on public.repository_resource_parts
  for select to authenticated using (
    exists (
      select 1 from public.repository_resources r
       where r.id = repository_resource_parts.resource_id
         and r.status = 'published'
         and public.repository_audience() = any (r.audiences)));

revoke all on public.repository_resources from anon;
revoke all on public.repository_resource_parts from anon;
grant select, insert, update, delete on public.repository_resources to authenticated;
grant select, insert, update, delete on public.repository_resource_parts to authenticated;
grant all on public.repository_resources to service_role;
grant all on public.repository_resource_parts to service_role;

-- ---------------------------------------------------------------------------
-- Storage: a private `repository` bucket, 50 MB a file (Supabase's free-plan
-- per-file ceiling). Admins upload into their own folder from the browser;
-- the people an item is for may sign its files — the rows decide, so a
-- draft's file, or one for another user type, stays closed even if its path
-- is known.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('repository', 'repository', false, 52428800, null)
    on conflict (id) do update
      set public = false, file_size_limit = 52428800;
  end if;

  if to_regclass('storage.objects') is not null then
    drop policy if exists "repository: admin insert own folder" on storage.objects;
    create policy "repository: admin insert own folder" on storage.objects
      for insert to authenticated with check (
        bucket_id = 'repository'
        and (storage.foldername(name))[1] = auth.uid()::text
        and (storage.foldername(name))[2] = 'repository'
        and public.is_admin());

    drop policy if exists "repository: admin read" on storage.objects;
    create policy "repository: admin read" on storage.objects
      for select to authenticated using (
        bucket_id = 'repository'
        and public.is_admin());

    drop policy if exists "repository: audience read" on storage.objects;
    create policy "repository: audience read" on storage.objects
      for select to authenticated using (
        bucket_id = 'repository'
        and exists (
          select 1
            from public.repository_resource_parts p
            join public.repository_resources r on r.id = p.resource_id
           where p.kind = 'file'
             and p.file_path = storage.objects.name
             and r.status = 'published'
             and public.repository_audience() = any (r.audiences)));

    -- Any admin may remove a repository file, not only its uploader, so
    -- deleting or editing another admin's item doesn't leave files behind.
    drop policy if exists "repository: admin delete" on storage.objects;
    create policy "repository: admin delete" on storage.objects
      for delete to authenticated using (
        bucket_id = 'repository'
        and public.is_admin());
  end if;
end $$;
