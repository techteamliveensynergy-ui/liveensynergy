-- 0151 — Generated analysis from 1 response (31 Dec 2026)
--
-- The team can have a report's analysis written however few people answered.
-- "Retry now" on an automatic report refused under 5 passed responses; it now
-- refuses only when there are none. Function body only: no data changes.
-- Unchanged: publishing to a brand still needs 5 responses.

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
    if coalesce(v_r.row_count, 0) < 1 then return 'too_few'; end if;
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

revoke all on function public.retry_report_now(uuid) from public, anon;
grant execute on function public.retry_report_now(uuid) to authenticated;
