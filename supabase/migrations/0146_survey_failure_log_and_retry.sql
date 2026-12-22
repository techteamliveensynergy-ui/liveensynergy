-- =============================================================================
-- 0146 — Survey failures are logged, and failed report jobs retry until the
-- service is back (client, 22 Dec 2026). On 21 Dec OpenAI retired the model we
-- used: every report failed, hand-made ones were never retried, and automatic
-- ones would have given up for good after three tries.
--
--   (1) survey_failures — one row per incident (not per try): what failed, how
--       often, when it's next tried, when it recovered or was given up on.
--       Admin-read; written only through the two functions below.
--   (2) log_survey_failure() / resolve_survey_failure() — service role only.
--   (3) survey_report_jobs / analysis_reports: `waiting_since` + how many times
--       the outside service failed. Those tries don't use up a job's three
--       attempts. analysis_reports also gets `retry_at` / `generating_since`.
--   (4) claim_analysis_report_retry() — next hand-made report due a retry, or
--       one whose background step died. Never a published report: its text
--       would reach the brand unreviewed.
--   (5) retry_report_now() — the admin "Retry now" button.
--   (6) claim_survey_report_job() re-declared from 0127: a job that stopped
--       three times is now logged instead of failing silently.
--   (7) Reports that failed on the retired model are queued for a retry.
--
-- Additive and re-runnable. Apply BEFORE the code.
-- =============================================================================

create table if not exists public.survey_failures (
  id            uuid primary key default gen_random_uuid(),
  subject_key   text not null,
  source        text not null check (source in ('report', 'analysis', 'submission')),
  label         text not null,
  template_id   uuid references public.survey_templates (id) on delete cascade,
  report_id     uuid references public.analysis_reports (id) on delete cascade,
  is_service    boolean not null default false,
  message       text not null,
  failures      integer not null default 1,
  first_at      timestamptz not null default now(),
  last_at       timestamptz not null default now(),
  next_retry_at timestamptz,
  resolved_at   timestamptz,
  gave_up_at    timestamptz
);
create unique index if not exists survey_failures_open_idx
  on public.survey_failures (subject_key) where resolved_at is null and gave_up_at is null;
create index if not exists survey_failures_last_idx on public.survey_failures (last_at desc);

alter table public.survey_failures enable row level security;
drop policy if exists "survey_failures: admin read" on public.survey_failures;
create policy "survey_failures: admin read" on public.survey_failures
  for select using (public.is_admin());
revoke insert, update, delete, truncate on public.survey_failures from anon, authenticated;

create or replace function public.log_survey_failure(
  p_key text, p_source text, p_label text, p_message text,
  p_template_id uuid default null, p_report_id uuid default null,
  p_is_service boolean default false, p_next_retry_at timestamptz default null,
  p_gave_up boolean default false)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.survey_failures as f
    (subject_key, source, label, message, template_id, report_id, is_service, next_retry_at, gave_up_at)
  values (p_key, p_source, left(p_label, 200), left(p_message, 1000), p_template_id, p_report_id,
          p_is_service, p_next_retry_at, case when p_gave_up then now() end)
  on conflict (subject_key) where resolved_at is null and gave_up_at is null do update
     set failures = f.failures + 1, last_at = now(), message = excluded.message,
         label = excluded.label, is_service = excluded.is_service,
         report_id = coalesce(excluded.report_id, f.report_id),
         next_retry_at = excluded.next_retry_at, gave_up_at = excluded.gave_up_at;
$$;

create or replace function public.resolve_survey_failure(p_key text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.survey_failures set resolved_at = now(), next_retry_at = null
   where subject_key = p_key and resolved_at is null and gave_up_at is null;
$$;

alter table public.survey_report_jobs
  add column if not exists waiting_since    timestamptz,
  add column if not exists service_failures integer not null default 0;
alter table public.analysis_reports
  add column if not exists waiting_since    timestamptz,
  add column if not exists service_failures integer not null default 0,
  add column if not exists attempts         integer not null default 0,
  add column if not exists retry_at         timestamptz,
  add column if not exists generating_since timestamptz;

create or replace function public.claim_analysis_report_retry()
returns setof public.analysis_reports
language sql
security definer
set search_path = public
as $$
  update public.analysis_reports r
     set status = 'generating', generating_since = now(), retry_at = null, attempts = r.attempts + 1
   where r.id = (
     select k.id from public.analysis_reports k
      where k.source = 'manual'
        and k.shared_with_brand_at is null
        and ((k.status = 'figures_only' and k.retry_at <= now())
             or (k.status = 'generating' and k.attempts < 3
                 and coalesce(k.generating_since, k.created_at) < now() - interval '15 minutes'))
      order by coalesce(k.retry_at, k.created_at)
      for update skip locked
      limit 1)
  returning r.*;
$$;

create or replace function public.retry_report_now(p_report_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_r   record;
  v_job record;
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select id, source, status, row_count, shared_with_brand_at, created_at, generating_since into v_r
    from public.analysis_reports where id = p_report_id for update;
  if not found then return 'not_found'; end if;
  if v_r.status = 'complete' then return 'complete'; end if;
  if v_r.shared_with_brand_at is not null then return 'published'; end if;

  if v_r.source = 'manual' then
    if v_r.status = 'generating'
       and coalesce(v_r.generating_since, v_r.created_at) > now() - interval '10 minutes' then
      return 'running';
    end if;
    update public.analysis_reports
       set status = 'figures_only', retry_at = now(), attempts = 0
     where id = p_report_id;
  else
    if v_r.row_count < 5 then return 'too_few'; end if;
    select id, status, started_at into v_job from public.survey_report_jobs
     where report_id = p_report_id order by created_at desc limit 1 for update;
    if not found then return 'not_found'; end if;
    if v_job.status = 'running' and v_job.started_at > now() - interval '15 minutes' then
      return 'running';
    end if;
    update public.survey_report_jobs
       set status = 'queued', not_before = now(), hold_until = null, attempts = 0, finished_at = null
     where id = v_job.id;
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, detail)
  values (auth.uid(), 'analysis_report.retry', 'analysis_report', p_report_id::text, '{}'::jsonb);
  return 'queued';
end;
$$;

create or replace function public.claim_survey_report_job()
returns setof public.survey_report_jobs
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dead record;
begin
  for v_dead in
    update public.survey_report_jobs j
       set status = 'failed', finished_at = now(),
           last_error = coalesce(j.last_error, 'Stopped without finishing three times.')
      from public.survey_templates t
     where t.id = j.template_id
       and j.status = 'running' and j.started_at < now() - interval '15 minutes' and j.attempts >= 3
    returning j.id, j.template_id, j.report_id, j.last_error, t.title
  loop
    perform public.log_survey_failure('job:' || v_dead.id, 'report', v_dead.title, v_dead.last_error,
      v_dead.template_id, v_dead.report_id, false, null, true);
  end loop;

  return query
  update public.survey_report_jobs j
     set status = 'running', attempts = j.attempts + 1, started_at = now()
   where j.id = (
     select k.id
       from public.survey_report_jobs k
      where (k.status = 'queued'
             and k.not_before <= now()
             and (k.hold_until is null
                  or k.hold_until <= now()
                  or not exists (select 1 from public.survey_responses r
                                  where r.template_id = k.template_id
                                    and r.quality_status in ('pending', 'review'))))
         or (k.status = 'running' and k.started_at < now() - interval '15 minutes' and k.attempts < 3)
      order by k.created_at
      for update skip locked
      limit 1)
  returning j.*;
end;
$$;

revoke all on function public.log_survey_failure(text, text, text, text, uuid, uuid, boolean, timestamptz, boolean) from public, anon, authenticated;
revoke all on function public.resolve_survey_failure(text) from public, anon, authenticated;
revoke all on function public.claim_analysis_report_retry() from public, anon, authenticated;
revoke all on function public.claim_survey_report_job() from public, anon, authenticated;
revoke all on function public.retry_report_now(uuid) from public, anon;
grant execute on function public.log_survey_failure(text, text, text, text, uuid, uuid, boolean, timestamptz, boolean) to service_role;
grant execute on function public.resolve_survey_failure(text) to service_role;
grant execute on function public.claim_analysis_report_retry() to service_role;
grant execute on function public.claim_survey_report_job() to service_role;
grant execute on function public.retry_report_now(uuid) to authenticated;

update public.analysis_reports
   set retry_at = now()
 where source = 'manual' and status = 'figures_only' and narrative is null
   and shared_with_brand_at is null and retry_at is null and service_failures = 0
   and error like 'OpenAI: The model%deprecated%';
