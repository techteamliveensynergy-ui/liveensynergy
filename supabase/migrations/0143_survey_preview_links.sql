-- Survey preview links for the Campaign Order Form (testing notes 6 Dec:
-- "if you open that it opens the admin page itself ... it needs to be a preview
-- link, not gated, and not giving access to the admin portal").
--
-- Each survey can have one unguessable preview token. /survey-preview/<token>
-- shows the survey as a participant sees it (no hidden fields, no attention-check
-- answers), needs no sign-in, saves nothing and exposes nothing else. The table
-- has no client policies: an admin mints/reads the token through the function,
-- anyone with the link reads through the token function. Re-runnable.

create table if not exists public.survey_preview_links (
  template_id uuid primary key references public.survey_templates(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table public.survey_preview_links enable row level security;

drop policy if exists "Admins read survey preview links" on public.survey_preview_links;
create policy "Admins read survey preview links" on public.survey_preview_links
  for select using (public.is_admin());

-- Admin-only: the token for a survey, created on first use.
create or replace function public.survey_preview_token(p_template_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token uuid;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;
  if not exists (select 1 from survey_templates where id = p_template_id) then
    return null;
  end if;
  insert into survey_preview_links (template_id) values (p_template_id)
    on conflict (template_id) do nothing;
  select token into v_token from survey_preview_links where template_id = p_template_id;
  return v_token;
end;
$$;
revoke all on function public.survey_preview_token(uuid) from public, anon;
grant execute on function public.survey_preview_token(uuid) to authenticated, service_role;

-- Anyone holding the link: the survey as a participant sees it.
create or replace function public.survey_preview_by_token(p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  t record;
  v_questions jsonb;
begin
  select st.* into t
    from survey_preview_links l join survey_templates st on st.id = l.template_id
   where l.token = p_token;
  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(
           case when q.type = 'attention_check' then to_jsonb(q) || jsonb_build_object('config', (q.config - 'expected_answer'))
                else to_jsonb(q) end
           order by q.order_index), '[]'::jsonb)
    into v_questions
    from survey_questions q
   where q.template_id = t.id and q.type <> 'hidden_field';

  return jsonb_build_object('template', to_jsonb(t), 'questions', v_questions);
end;
$$;
revoke all on function public.survey_preview_by_token(uuid) from public;
grant execute on function public.survey_preview_by_token(uuid) to anon, authenticated, service_role;
