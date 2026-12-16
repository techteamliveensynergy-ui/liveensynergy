-- Brands choose ONE proposed event per campaign (client, 16 Dec 2026).
--
-- A campaign can have several proposed events. When the brand accepts one, the
-- others are put ON HOLD quietly — kept, not rejected, and hidden from the
-- brand's list — and they come back by themselves if the accepted event falls
-- through (the brand takes its agreement back, declines it, the artist or the
-- team withdraws it, or the terms change). Declining stays free: any number of
-- proposals, including all of them. When the deal confirms, the held ones are
-- withdrawn exactly as before (agree_to_sponsorship).
--
-- Additive; re-runnable.

alter table public.sponsored_events
  add column if not exists brand_held_at timestamptz;
comment on column public.sponsored_events.brand_held_at is
  'Set while the brand has accepted a different event for the same campaign; cleared when that one falls through.';

-- 1. Hold the siblings when the brand accepts -----------------------------------
create or replace function public.sponsored_events_hold_siblings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.campaign_id is null or new.status <> 'in_progress' or new.cancelled_at is not null then
    return null;
  end if;
  if not (new.brand_agreed and not coalesce(old.brand_agreed, false)) then
    return null;
  end if;
  update sponsored_events se
     set brand_held_at = now()
   where se.campaign_id = new.campaign_id
     and se.id <> new.id
     and se.status = 'in_progress'
     and se.cancelled_at is null
     and not se.brand_agreed
     and se.brand_held_at is null;
  return null;
end;
$$;
drop trigger if exists sponsored_events_hold_siblings on public.sponsored_events;
create trigger sponsored_events_hold_siblings
  after update of brand_agreed on public.sponsored_events
  for each row execute function public.sponsored_events_hold_siblings();

-- 2. Release them when nothing is accepted any more -----------------------------
create or replace function public.sponsored_events_release_holds()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.campaign_id is null then
    return null;
  end if;
  -- Only when this row stopped being the accepted one.
  if not ((old.brand_agreed and not new.brand_agreed)
          or (old.status = 'in_progress' and new.status = 'withdrawn')
          or (old.cancelled_at is null and new.cancelled_at is not null)) then
    return null;
  end if;
  if exists (
    select 1 from sponsored_events se
     where se.campaign_id = new.campaign_id
       and se.id <> new.id
       and ((se.status = 'in_progress' and se.brand_agreed and se.cancelled_at is null)
            or se.status in ('confirmed', 'completed'))
  ) then
    return null;
  end if;
  update sponsored_events se
     set brand_held_at = null
   where se.campaign_id = new.campaign_id
     and se.brand_held_at is not null;
  return null;
end;
$$;
drop trigger if exists sponsored_events_release_holds on public.sponsored_events;
create trigger sponsored_events_release_holds
  after update of status, brand_agreed, cancelled_at on public.sponsored_events
  for each row execute function public.sponsored_events_release_holds();

-- 3. Nobody but the system moves the hold marker --------------------------------
create or replace function public.sponsored_events_hold_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.brand_held_at is distinct from old.brand_held_at and public.is_untrusted_writer() then
    raise exception 'The hold on a proposal is managed automatically' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists sponsored_events_hold_guard on public.sponsored_events;
create trigger sponsored_events_hold_guard
  before update of brand_held_at on public.sponsored_events
  for each row execute function public.sponsored_events_hold_guard();

-- 4. A held proposal can't be accepted (agree_to_sponsorship as in 0066, plus the guard)
create or replace function agree_to_sponsorship(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event        record;
  v_is_brand     boolean := false;
  v_is_artist    boolean := false;
  v_brand_agreed boolean;
  v_artist_agreed boolean;
  v_clash        record;
  v_withdrawn    jsonb := '[]'::jsonb;
begin
  -- Lock the event for the rest of the transaction. A second agreement on the
  -- same row waits here rather than reading stale flags.
  select * into v_event
    from sponsored_events
   where id = p_event_id
   for update;

  if not found then
    return jsonb_build_object('outcome', 'not_party', 'reason', 'That sponsorship no longer exists.');
  end if;

  -- `security definer` bypasses RLS, so authorisation is explicit.
  v_is_artist := v_event.artist_profile_id = auth.uid();
  select exists (
    select 1 from brands b
     where b.id = v_event.brand_id and b.profile_id = auth.uid()
  ) into v_is_brand;

  if not (v_is_brand or v_is_artist) then
    return jsonb_build_object('outcome', 'not_party', 'reason', 'You are not a party to this sponsorship.');
  end if;

  if v_event.status <> 'in_progress' then
    return jsonb_build_object(
      'outcome', 'locked',
      'reason', case v_event.status
                  when 'withdrawn' then 'This proposal was withdrawn — the campaign was settled on a different event, or has ended.'
                  else 'This sponsorship is already confirmed; its terms are locked.'
                end);
  end if;

  -- 0144: this proposal is on hold because the brand accepted another event for
  -- the campaign. It can't be accepted until that one falls through (the hold
  -- then lifts by itself). The artist's side is unaffected.
  if v_is_brand and v_event.brand_held_at is not null and not v_event.brand_agreed then
    return jsonb_build_object(
      'outcome', 'locked',
      'reason', 'You have accepted another event for this campaign, so this one is on hold. If that one falls through, this proposal comes back.');
  end if;

  v_brand_agreed  := case when v_is_brand  then not v_event.brand_agreed  else v_event.brand_agreed  end;
  v_artist_agreed := case when v_is_artist then not v_event.artist_agreed else v_event.artist_agreed end;

  -- Not the second agreement — just record it and stop.
  if not (v_brand_agreed and v_artist_agreed) then
    update sponsored_events
       set brand_agreed = v_brand_agreed,
           artist_agreed = v_artist_agreed
     where id = p_event_id;
    return jsonb_build_object(
      'outcome',
      case when (v_is_brand and not v_brand_agreed) or (v_is_artist and not v_artist_agreed)
           then 'withdrew_agreement' else 'agreed' end,
      'reason', null, 'withdrawn', v_withdrawn);
  end if;

  -- This agreement would confirm the deal. Take the campaign lock first so two
  -- siblings can't both get past the checks below, then look for anything
  -- already settled that this would clash with.
  if v_event.campaign_id is not null then
    perform 1 from campaigns where id = v_event.campaign_id for update;

    select se.reference, se.name into v_clash
      from sponsored_events se
     where se.campaign_id = v_event.campaign_id
       and se.id <> p_event_id
       and se.status in ('confirmed', 'completed')
     limit 1;

    if found then
      return jsonb_build_object(
        'outcome', 'conflict',
        'reason', format(
          'This campaign has already been settled on %s. Your agreement was recorded but the sponsorship can''t be confirmed — contact the Live En Synergy team.',
          v_clash.name));
    end if;
  end if;

  if v_event.listing_id is not null then
    select se.reference, se.name into v_clash
      from sponsored_events se
     where se.listing_id = v_event.listing_id
       and se.id <> p_event_id
       and se.status in ('confirmed', 'completed')
     limit 1;

    if found then
      return jsonb_build_object(
        'outcome', 'conflict',
        'reason', 'This event is already committed to another confirmed sponsorship. Contact the Live En Synergy team.');
    end if;
  end if;

  update sponsored_events
     set brand_agreed = true, artist_agreed = true, status = 'confirmed'
   where id = p_event_id;

  if v_event.campaign_id is not null then
    update campaigns c
       -- 0066: the campaign stays open (in_progress). It used to be set to
       -- 'closed' here, which told the brand "closed" at the very moment its
       -- campaign started. matched_listing_id (and the settled sponsorship,
       -- see open_campaigns below) is what takes it off the artists' list.
       set matched_listing_id = coalesce(v_event.listing_id, c.matched_listing_id)
     where c.id = v_event.campaign_id;

    with losers as (
      update sponsored_events se
         set status = 'withdrawn'
       where se.campaign_id = v_event.campaign_id
         and se.id <> p_event_id
         and se.status = 'in_progress'
      returning se.id, se.reference, se.name, se.artist_profile_id, se.listing_id
    ),
    freed as (
      update event_listings el
         set status = 'available'
       where el.id in (select l.listing_id from losers l where l.listing_id is not null)
         and (v_event.listing_id is null or el.id <> v_event.listing_id)
      returning el.id
    )
    select coalesce(
             jsonb_agg(jsonb_build_object(
               'id', l.id, 'reference', l.reference,
               'name', l.name, 'artist_profile_id', l.artist_profile_id)),
             '[]'::jsonb)
      into v_withdrawn
      from losers l;
  end if;

  return jsonb_build_object('outcome', 'confirmed', 'reason', null, 'withdrawn', v_withdrawn);
end;
$$;

grant execute on function agree_to_sponsorship(uuid) to authenticated;
