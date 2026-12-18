-- =============================================================================
-- 0136 — The campaign brand's name and logo for a survey's welcome and
-- thank-you screens (QA 1 Dec: "the survey welcome screen is still a plain
-- white card"). The default layout — brand logo in a circle, a separation line,
-- the message and ticks beside it — only appeared when the survey had its own
-- footer logo set. It now falls back to the campaign's brand.
--
-- survey_brand(template) returns just {brand_name, logo_url} — the same fields
-- the public brand profile already shows — for a survey linked to a campaign
-- whose brand has a public profile; null otherwise. Callable signed out, since
-- the welcome screen comes before sign-in. Re-runnable.
-- =============================================================================

create or replace function public.survey_brand(p_template_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('brand_name', pbp.brand_name, 'logo_url', pbp.logo_url)
    from public.survey_templates t
    join public.campaigns c on c.id = t.campaign_id
    join public.brands b on b.id = c.brand_id
    join public.public_brand_profiles pbp on pbp.profile_id = b.profile_id
   where t.id = p_template_id;
$$;
revoke all on function public.survey_brand(uuid) from public;
grant execute on function public.survey_brand(uuid) to anon, authenticated, service_role;
