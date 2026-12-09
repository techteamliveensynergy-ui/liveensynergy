-- =============================================================================
-- 0139 — Testing notes, 6 Dec 2026.
--
-- 1. Venue postcode on an event listing ("Artists - adding events, venue -
--    postcode"). Nullable text; the artist types it or the Google Places
--    venue search fills it.
--
-- 2. A brand can DECLINE an event the team proposed for its campaign ("Also
--    need an option for Brand to Decline to an event they don't want to
--    partner with"). The brand has no write to sponsored_events.status (the
--    0061 guard refuses it), so this is a definer function:
--      * only the campaign's own brand, only while the proposal is still being
--        agreed (status in_progress) — a confirmed partnership is cancelled
--        through the team (request_event_cancellation, 0114), not declined;
--      * a reason is required (the team needs it to suggest something better);
--      * the proposal becomes 'withdrawn' with brand_declined_at / reason
--        recorded on it (the 0134 activity log records the move with the
--        brand as the actor);
--      * the listing goes back to 'available' if it was marked matched for
--        this proposal and nothing else is using it.
--    The app then tells the admins and — only if the artist could see the
--    proposal (paid campaign, 0118) — the artist. Two notifications seeded.
-- Re-runnable.
-- =============================================================================

alter table public.event_listings add column if not exists postcode text;
comment on column public.event_listings.postcode is 'Venue postcode (0139).';

alter table public.sponsored_events
  add column if not exists brand_declined_at     timestamptz,
  add column if not exists brand_decline_reason  text;
comment on column public.sponsored_events.brand_declined_at is
  'The brand declined this proposed event (0139) — status is withdrawn.';

create or replace function public.brand_decline_proposal(p_event_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev       record;
  v_reason   text := nullif(btrim(coalesce(p_reason, '')), '');
  v_unpaid   boolean;
begin
  if v_reason is null then
    raise exception 'Please tell us why you''re declining this event.' using errcode = '22023';
  end if;

  select se.id, se.reference, se.name, se.status, se.listing_id, se.campaign_id, se.artist_profile_id,
         c.status as campaign_status, c.reference as campaign_reference, b.brand_name
    into v_ev
    from sponsored_events se
    join campaigns c on c.id = se.campaign_id
    join brands b on b.id = se.brand_id
   where se.id = p_event_id and b.profile_id = auth.uid()
   for update of se;
  if not found then
    raise exception 'Event not found.' using errcode = '42501';
  end if;
  if v_ev.status <> 'in_progress' then
    raise exception 'This event is no longer waiting for your decision.' using errcode = '22023';
  end if;

  update sponsored_events
     set status = 'withdrawn',
         brand_agreed = false,
         brand_declined_at = now(),
         brand_decline_reason = left(v_reason, 1000)
   where id = p_event_id;

  -- Free the listing if this proposal was what marked it matched.
  if v_ev.listing_id is not null and not exists (
    select 1 from sponsored_events o
     where o.listing_id = v_ev.listing_id and o.id <> p_event_id
       and o.status in ('in_progress', 'confirmed', 'completed')
  ) then
    update event_listings set status = 'available'
     where id = v_ev.listing_id and status = 'matched';
  end if;

  v_unpaid := v_ev.campaign_status = 'awaiting_payment';
  return jsonb_build_object(
    'reference', v_ev.reference,
    'event_name', v_ev.name,
    'campaign_id', v_ev.campaign_id,
    'campaign_reference', v_ev.campaign_reference,
    'brand_name', v_ev.brand_name,
    -- The artist never saw a proposal on an unpaid campaign (0118).
    'artist_profile_id', case when v_unpaid then null else v_ev.artist_profile_id end
  );
end;
$$;
revoke all on function public.brand_decline_proposal(uuid, text) from public, anon;
grant execute on function public.brand_decline_proposal(uuid, text) to authenticated;

-- Notifications ---------------------------------------------------------------
insert into public.notification_events (key, name, description, category, audience, variables, sort_order) values
  ('admin.brand_declined_event', 'Brand declined a proposed event',
   'A brand declined an event the team proposed for its campaign, with a reason — suggest another.',
   'admin', 'The admin team', '{brand_name,event_name,reference,campaign_reference,reason}', 472),
  ('sponsorship.brand_declined', 'Brand declined your event',
   'The brand decided not to go ahead with a proposed partnership on your event.',
   'artist', 'The artist', '{user_name,event_name,reference}', 248)
on conflict (key) do nothing;

insert into public.notification_settings (event_key, email_button)
select key, true from public.notification_events where key = 'admin.brand_declined_event'
on conflict (event_key) do nothing;
insert into public.notification_settings (event_key)
select key from public.notification_events where key = 'sponsorship.brand_declined'
on conflict (event_key) do nothing;

insert into public.notification_templates (event_key, channel, subject, body)
select v.event_key, v.channel, v.subject, v.body
  from (values
    ('admin.brand_declined_event', 'in_app', '{{brand_name}} declined {{event_name}}',
     '{{brand_name}} declined {{event_name}} ({{reference}}) for {{campaign_reference}}. Reason: {{reason}}'),
    ('admin.brand_declined_event', 'email', '{{brand_name}} declined a proposed event · Live·En·Synergy',
     'Hi,' || chr(10) || chr(10) ||
     '{{brand_name}} declined {{event_name}} ({{reference}}), proposed for {{campaign_reference}}.' || chr(10) || chr(10) ||
     'Their reason: {{reason}}' || chr(10) || chr(10) ||
     'You can suggest another event from the campaign page.' || chr(10) || chr(10) ||
     '— Live·En·Synergy'),
    ('sponsorship.brand_declined', 'in_app', 'Partnership not going ahead: {{event_name}}',
     'The brand has decided not to go ahead with the proposed partnership on {{event_name}} ({{reference}}). Your event is free for other partnerships.'),
    ('sponsorship.brand_declined', 'email', 'Partnership not going ahead · Live·En·Synergy',
     'Hi {{user_name}},' || chr(10) || chr(10) ||
     'The brand has decided not to go ahead with the proposed partnership on {{event_name}} ({{reference}}). There''s nothing you need to do — your event is free for other partnerships, and our team will be in touch about other opportunities.' || chr(10) || chr(10) ||
     '— The Live·En·Synergy team')
  ) as v(event_key, channel, subject, body)
 where not exists (select 1 from public.notification_templates t where t.event_key = v.event_key and t.channel = v.channel);
