-- =============================================================================
-- Client, 29 Dec 2026. Additive and safe to re-run.
--
-- 1. "Request a change" is now the only thing a party sends the team, including
--    "this event can't go ahead". The campaign activity log (0134) recorded
--    cancellation asks but not change requests, so log those too.
-- 2. The brand's survey reports sit inside each survey's card. The published
--    report list doesn't say which survey a report came from, so this adds that
--    link (same checks as brand_analysis_reports()).
-- =============================================================================

create or replace function campaign_activity_change_requests()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  se sponsored_events;
  v_ev jsonb;
begin
  select * into se from sponsored_events where id = new.sponsored_event_id;
  if not found or se.campaign_id is null then
    return new;
  end if;
  v_ev := jsonb_build_object('event', se.name, 'event_reference', se.reference);
  if tg_op = 'INSERT' then
    perform log_campaign_activity(se.campaign_id, 'event.change_requested',
      v_ev || jsonb_build_object('reason', new.summary),
      se.id, null, coalesce(new.requested_by, auth.uid()), new.created_at);
  elsif new.status is distinct from old.status then
    perform log_campaign_activity(se.campaign_id, 'event.change_resolved',
      v_ev || jsonb_build_object('reason', new.status::text, 'admin_note', new.admin_response),
      se.id, null, coalesce(new.resolved_by, auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_change_requests on sponsored_event_change_requests;
create trigger campaign_activity_change_requests
  after insert or update on sponsored_event_change_requests
  for each row execute function campaign_activity_change_requests();

create or replace function public.brand_analysis_report_surveys(p_campaign_id uuid default null)
returns table (report_id uuid, survey_template_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.survey_template_id
    from public.analysis_reports r
   where r.shared_with_brand_at is not null
     and r.row_count >= 5
     and r.campaign_id is not null
     and r.survey_template_id is not null
     and (p_campaign_id is null or r.campaign_id = p_campaign_id)
     and public.is_my_brand_campaign(r.campaign_id)
$$;
revoke all on function public.brand_analysis_report_surveys(uuid) from public, anon;
grant execute on function public.brand_analysis_report_surveys(uuid) to authenticated;
