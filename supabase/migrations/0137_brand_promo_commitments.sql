-- =============================================================================
-- 0137 — The brand sees the agreed social-media commitments (QA 1 Dec: "brands
-- still can't see the agreed channels, handles, number of posts or post texts —
-- only the approved proof posts").
--
-- They live on the artist's fulfilment form (sponsored_event_fulfilment, 0104),
-- which the brand deliberately can't read: it also holds the special terms. So
-- rather than a table policy, brand_promo_commitments(event) returns only the
-- promotional part — channels, accounts/URLs to tag, number of posts, start
-- date, post texts and other promotional requirements — plus when the form was
-- sent and when the artist confirmed it. Only for the partnership's own brand
-- (or an admin), and only once the team has marked the form ready. Re-runnable.
-- =============================================================================

create or replace function public.brand_promo_commitments(p_event_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
           'promo_channels',    f.promo_channels,
           'promo_post_count',  f.promo_post_count,
           'promo_social_urls', f.promo_social_urls,
           'promo_start_date',  f.promo_start_date,
           'promo_post_texts',  f.promo_post_texts,
           'promo_other',       f.promo_other,
           'ready_at',          f.ready_at,
           'artist_ack_at',     f.artist_ack_at)
    from public.sponsored_event_fulfilment f
    join public.sponsored_events se on se.id = f.sponsored_event_id
    join public.brands b on b.id = se.brand_id
   where f.sponsored_event_id = p_event_id
     and f.ready_at is not null
     and (b.profile_id = auth.uid() or public.is_admin());
$$;
revoke all on function public.brand_promo_commitments(uuid) from public, anon;
grant execute on function public.brand_promo_commitments(uuid) to authenticated;
