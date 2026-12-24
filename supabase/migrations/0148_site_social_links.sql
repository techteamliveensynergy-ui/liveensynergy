-- 0148 — Social media links in the website footer, set by admins (client, 24 Dec 2026).
-- Additive: a new table only. Everyone may read it (it's printed on every public
-- page); only admins may change it.

create table if not exists public.site_social_links (
  platform   text primary key check (platform in ('x', 'instagram', 'linkedin', 'youtube')),
  url        text not null check (url ~* '^https?://' and length(url) <= 500),
  updated_at timestamptz not null default now()
);

alter table public.site_social_links enable row level security;

drop policy if exists "site_social_links: public read" on public.site_social_links;
create policy "site_social_links: public read" on public.site_social_links
  for select to anon, authenticated using (true);

drop policy if exists "site_social_links: admin write" on public.site_social_links;
create policy "site_social_links: admin write" on public.site_social_links
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.site_social_links to anon, authenticated;
grant insert, update, delete on public.site_social_links to authenticated;
