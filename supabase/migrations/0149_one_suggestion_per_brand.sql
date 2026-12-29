-- An event is put to a brand ONCE (client, 29 Dec 2026: "admin was able to send
-- the same event multiple times to the same brand ... only once should be
-- allowed").
--
-- The admin's check looked at one campaign at a time, so the same listing could
-- be suggested to the same brand again under another of its campaigns, and it
-- was a read-then-insert in the app, so a double click or a second tab could
-- get two rows in before either was seen.
--
-- The rule, enforced here for every insert (admin suggestion or a party's own
-- proposal): a brand can have one suggestion of a listing that still stands —
-- open, on hold, agreed, confirmed or completed — and one it DECLINED counts
-- for good. Only a suggestion our side withdrew or cancelled, which the brand
-- never turned down, frees the event to be put to that brand again.
-- Mirrored by suggestionStands() in src/lib/event-safety.ts.
--
-- Existing duplicates are left alone (a trigger, not a unique index, so this
-- applies cleanly to a database that already has them); the team withdraws the
-- extra ones from the admin pages. Additive; re-runnable.

create index if not exists sponsored_events_brand_listing_idx
  on public.sponsored_events (brand_id, listing_id)
  where listing_id is not null;

create or replace function public.sponsored_events_one_per_brand()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.brand_id is null or new.listing_id is null then
    return new;
  end if;
  -- A row that arrives already withdrawn (and not declined) puts nothing in
  -- front of the brand.
  if new.status = 'withdrawn' and new.brand_declined_at is null then
    return new;
  end if;

  -- Two suggestions of the same event to the same brand arriving together
  -- queue here, so the second one sees the first.
  perform pg_advisory_xact_lock(
    hashtextextended(new.brand_id::text || ':' || new.listing_id::text, 0)
  );

  if exists (
    select 1
      from sponsored_events se
     where se.brand_id = new.brand_id
       and se.listing_id = new.listing_id
       and (se.status <> 'withdrawn' or se.brand_declined_at is not null)
  ) then
    raise exception 'EVENT_ALREADY_SUGGESTED: this event has already been put to this brand';
  end if;
  return new;
end;
$$;

drop trigger if exists sponsored_events_one_per_brand on public.sponsored_events;
create trigger sponsored_events_one_per_brand
  before insert on public.sponsored_events
  for each row execute function public.sponsored_events_one_per_brand();
