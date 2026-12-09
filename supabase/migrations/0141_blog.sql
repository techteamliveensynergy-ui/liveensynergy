-- =============================================================================
-- 0141 — Blog (Daily Standup 9 Dec 2026: "publish blog articles addressing
-- event sponsorship and user questions to drive organic traffic").
--
-- Posts are written by admins in the dashboard (Admin → Blog) and shown on the
-- public site at /blog and /blog/<slug>. Markdown body; the site renders it
-- with raw HTML escaped.
--
-- RLS: anyone (signed out too) reads a post once it is published and its
-- publish time has come; admins read and write everything. Nobody else
-- writes. Re-runnable.
-- =============================================================================

create table if not exists public.blog_posts (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique
                     check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  title            text not null check (length(btrim(title)) between 1 and 200),
  excerpt          text check (excerpt is null or length(excerpt) <= 500),
  body_md          text not null default '',
  cover_image_url  text,
  cover_image_alt  text,
  author_name      text,
  -- Who the post is mostly for; drives the filter chips on /blog.
  audience         text not null default 'all' check (audience in ('all', 'brands', 'artists', 'audience')),
  tags             text[] not null default '{}',
  seo_title        text check (seo_title is null or length(seo_title) <= 70),
  seo_description  text check (seo_description is null or length(seo_description) <= 170),
  status           text not null default 'draft' check (status in ('draft', 'published')),
  published_at     timestamptz,
  created_by       uuid references public.profiles (id) on delete set null,
  updated_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists blog_posts_published_idx
  on public.blog_posts (published_at desc) where status = 'published';

-- Publishing stamps the time once (an admin may also set it — scheduling);
-- every edit stamps updated_at.
create or replace function public.blog_posts_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists blog_posts_touch on public.blog_posts;
create trigger blog_posts_touch
  before insert or update on public.blog_posts
  for each row execute function public.blog_posts_touch();

alter table public.blog_posts enable row level security;

drop policy if exists "blog_posts: public read published" on public.blog_posts;
create policy "blog_posts: public read published" on public.blog_posts
  for select
  using (status = 'published' and published_at is not null and published_at <= now());

drop policy if exists "blog_posts: admin all" on public.blog_posts;
create policy "blog_posts: admin all" on public.blog_posts
  for all
  using (is_admin())
  with check (is_admin());

grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
