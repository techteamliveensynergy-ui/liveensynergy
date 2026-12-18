-- 0134: Campaign activity log — an admin-only, append-only audit timeline per
-- campaign (client, 1 Dec 2026: "logs of a campaign completely … timing wise,
-- date wise, user emails … invoice and payment transaction ids … downloadable
-- as CSV for audits").
--
-- Before this, most milestones kept only their latest state (order form
-- sent_at overwritten on resend, published_at on republish) and several kept
-- nothing at all (brand/artist agreed and event confirmed were booleans).
-- From now on every milestone is written here by triggers, with who did it
-- (id + name/email/role frozen at that moment) and when. A backfill at the end
-- reconstructs what the existing columns still hold for older campaigns
-- (backfilled = true); what was never stored stays absent.
--
-- 1. invoices: Stripe payment identifiers (filled by the webhook on payment).
-- 2. campaign_activity table, RLS (admin read only, no writes), append-only.
-- 3. log_campaign_activity() — the one writer; never raises (a logging failure
--    must not fail the action that triggered it).
-- 4. Triggers on campaigns, campaign_status_events, campaign_intake_requests,
--    campaign_order_forms, invoices, invoice_refunds, payment_events,
--    sponsored_events, sponsored_event_fulfilment, survey_templates,
--    sponsored_event_cancellation_requests.
-- 5. One-time backfill.

-- 1 ---------------------------------------------------------------------------
alter table invoices
  add column if not exists stripe_payment_intent_id text,
  add column if not exists stripe_charge_id         text,
  add column if not exists payment_method_type      text;

comment on column invoices.stripe_payment_intent_id is 'Stripe PaymentIntent that paid the invoice (webhook, 0134).';
comment on column invoices.stripe_charge_id is 'Stripe Charge that paid the invoice (webhook, 0134).';
comment on column invoices.payment_method_type is 'How it was paid, from the Stripe charge (card, customer_balance, bacs_debit …) (0134).';

-- 2 ---------------------------------------------------------------------------
create table if not exists campaign_activity (
  id                 bigint generated always as identity primary key,
  campaign_id        uuid not null references campaigns (id) on delete cascade,
  sponsored_event_id uuid references sponsored_events (id) on delete set null,
  invoice_id         uuid references invoices (id) on delete set null,
  action             text not null,
  actor_id           uuid references profiles (id) on delete set null,
  -- Frozen at the time, so the log still reads correctly after a profile
  -- changes or is deleted. 'system' = no signed-in user (webhook, cron);
  -- 'not recorded' = a backfilled step whose actor was never stored.
  actor_role         text,
  actor_name         text,
  actor_email        text,
  detail             jsonb not null default '{}'::jsonb,
  occurred_at        timestamptz not null default now(),
  recorded_at        timestamptz not null default now(),
  backfilled         boolean not null default false
);

create index if not exists campaign_activity_campaign_idx on campaign_activity (campaign_id, occurred_at, id);
create index if not exists campaign_activity_event_idx on campaign_activity (sponsored_event_id) where sponsored_event_id is not null;

alter table campaign_activity enable row level security;
drop policy if exists "campaign_activity: admin read" on campaign_activity;
create policy "campaign_activity: admin read" on campaign_activity for select using (is_admin());
revoke all on campaign_activity from anon, authenticated;
grant select on campaign_activity to authenticated;

-- Append-only. Edits are refused, except the FK set-nulls when an event,
-- invoice or profile is deleted; deletes only when the campaign itself is
-- gone (on delete cascade — deleting a test campaign must still work).
create or replace function campaign_activity_append_only()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from campaigns where id = old.campaign_id) then
      raise exception 'campaign_activity is append-only';
    end if;
    return old;
  end if;
  if row(new.id, new.campaign_id, new.action, new.actor_role, new.actor_name, new.actor_email,
         new.detail, new.occurred_at, new.recorded_at, new.backfilled)
     is distinct from
     row(old.id, old.campaign_id, old.action, old.actor_role, old.actor_name, old.actor_email,
         old.detail, old.occurred_at, old.recorded_at, old.backfilled)
     or (new.sponsored_event_id is not null and new.sponsored_event_id is distinct from old.sponsored_event_id)
     or (new.invoice_id is not null and new.invoice_id is distinct from old.invoice_id)
     or (new.actor_id is not null and new.actor_id is distinct from old.actor_id) then
    raise exception 'campaign_activity is append-only';
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_append_only on campaign_activity;
create trigger campaign_activity_append_only
  before update or delete on campaign_activity
  for each row execute function campaign_activity_append_only();

-- 3 ---------------------------------------------------------------------------
create or replace function log_campaign_activity(
  p_campaign   uuid,
  p_action     text,
  p_detail     jsonb default '{}'::jsonb,
  p_event      uuid default null,
  p_invoice    uuid default null,
  p_actor      uuid default auth.uid(),
  p_at         timestamptz default null,
  p_backfilled boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role  text;
  v_name  text;
  v_email text;
begin
  if p_campaign is null then
    return;
  end if;
  if p_actor is not null then
    select role::text, full_name, email into v_role, v_name, v_email from profiles where id = p_actor;
  end if;
  insert into campaign_activity
    (campaign_id, sponsored_event_id, invoice_id, action, actor_id, actor_role, actor_name, actor_email,
     detail, occurred_at, backfilled)
  values
    (p_campaign, p_event, p_invoice, p_action, p_actor,
     coalesce(v_role, case when p_actor is null then case when p_backfilled then 'not recorded' else 'system' end end), v_name, v_email,
     coalesce(jsonb_strip_nulls(p_detail), '{}'::jsonb), coalesce(p_at, now()), p_backfilled);
exception when others then
  raise warning 'campaign_activity (%): %', p_action, sqlerrm;
end;
$$;

revoke all on function log_campaign_activity(uuid, text, jsonb, uuid, uuid, uuid, timestamptz, boolean) from public, anon, authenticated;

-- 4 ---------------------------------------------------------------------------

-- Campaigns: creation, the payment gate opening (paid or waived — those moves
-- write no campaign_status_events row), waivers and opening to the audience.
-- Complete / close / reopen are logged from campaign_status_events, which
-- carries the reason and note (admin_change_campaign_status writes that row
-- after updating the campaign).
create or replace function campaign_activity_campaigns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform log_campaign_activity(new.id, 'campaign.created',
      jsonb_build_object('reference', new.reference, 'status', new.status::text));
    return new;
  end if;

  if old.status::text = 'awaiting_payment' and new.status::text = 'in_progress' then
    perform log_campaign_activity(new.id, 'campaign.payment_gate_opened',
      jsonb_build_object('from', old.status::text, 'to', new.status::text,
                         'via', case when new.payment_waived_at is not null then 'waiver' else 'payment' end));
  end if;
  if new.payment_waived_at is not null and old.payment_waived_at is null then
    perform log_campaign_activity(new.id, 'campaign.payment_waived',
      jsonb_build_object('reason', new.payment_waived_reason), null, null,
      coalesce(new.payment_waived_by, auth.uid()));
  end if;
  if new.opens_at is distinct from old.opens_at then
    if new.opens_at is null then
      perform log_campaign_activity(new.id, 'campaign.opening_reset', '{}'::jsonb);
    else
      perform log_campaign_activity(new.id, 'campaign.opening_set',
        jsonb_build_object('opens_at', new.opens_at, 'reason', new.open_override_reason), null, null,
        coalesce(new.opened_by, auth.uid()));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_campaigns on campaigns;
create trigger campaign_activity_campaigns
  after insert or update on campaigns
  for each row execute function campaign_activity_campaigns();

create or replace function campaign_activity_status_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform log_campaign_activity(new.campaign_id, 'campaign.status_changed',
    jsonb_build_object('from', new.from_status::text, 'to', new.to_status::text,
                       'reason', new.reason, 'note', new.note),
    null, null, coalesce(new.created_by, auth.uid()), new.created_at);
  return new;
end;
$$;

drop trigger if exists campaign_activity_status_events on campaign_status_events;
create trigger campaign_activity_status_events
  after insert on campaign_status_events
  for each row execute function campaign_activity_status_events();

create or replace function campaign_activity_intake()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.converted_campaign_id is not null and old.converted_campaign_id is null then
    perform log_campaign_activity(new.converted_campaign_id, 'campaign.converted_from_request',
      jsonb_build_object('request_id', new.id, 'request_submitted_at', new.created_at));
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_intake on campaign_intake_requests;
create trigger campaign_activity_intake
  after update on campaign_intake_requests
  for each row execute function campaign_activity_intake();

-- Campaign Order Form.
create or replace function campaign_activity_order_forms()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref jsonb := jsonb_build_object('order_form', new.reference);
begin
  if tg_op = 'INSERT' then
    perform log_campaign_activity(new.campaign_id, 'order_form.created', v_ref, null, null,
      coalesce(new.created_by, auth.uid()));
    if new.status::text = 'sent' then
      perform log_campaign_activity(new.campaign_id, 'order_form.sent', v_ref, null, null,
        coalesce(new.sent_by, auth.uid()));
    end if;
    return new;
  end if;

  if new.status::text is distinct from old.status::text then
    case new.status::text
      when 'sent' then
        perform log_campaign_activity(new.campaign_id, 'order_form.sent', v_ref, null, null,
          coalesce(new.sent_by, auth.uid()));
      when 'changes_requested' then
        perform log_campaign_activity(new.campaign_id, 'order_form.changes_requested',
          v_ref || jsonb_build_object('note', new.changes_requested_note));
      when 'approved' then
        perform log_campaign_activity(new.campaign_id, 'order_form.approved',
          v_ref || jsonb_build_object('details_approved', new.consent_details_approved,
                                      'terms_accepted', new.consent_terms_accepted),
          null, null, coalesce(new.approved_by, auth.uid()));
      else
        perform log_campaign_activity(new.campaign_id, 'order_form.status_changed',
          v_ref || jsonb_build_object('from', old.status::text, 'to', new.status::text));
    end case;
  elsif new.status::text = 'sent' and new.sent_at is distinct from old.sent_at then
    perform log_campaign_activity(new.campaign_id, 'order_form.resent', v_ref, null, null,
      coalesce(new.sent_by, auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_order_forms on campaign_order_forms;
create trigger campaign_activity_order_forms
  after insert or update on campaign_order_forms
  for each row execute function campaign_activity_order_forms();

-- Invoices (campaign-linked: directly, or through their sponsored event).
create or replace function campaign_activity_invoice_detail(i invoices)
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'invoice', i.reference,
    'kind', i.kind,
    'amount_gbp', i.amount_gbp,
    'subtotal_gbp', i.subtotal_gbp,
    'vat_gbp', i.vat_gbp,
    'stripe_mode', i.stripe_mode,
    'stripe_invoice_id', i.stripe_invoice_id,
    'stripe_invoice_number', i.stripe_invoice_number,
    'external_ref', i.external_invoice_ref
  );
$$;

create or replace function campaign_activity_invoices()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_campaign uuid := coalesce(new.campaign_id,
    (select campaign_id from sponsored_events where id = new.sponsored_event_id));
  v_detail jsonb;
begin
  if v_campaign is null then
    return new;
  end if;
  v_detail := campaign_activity_invoice_detail(new);

  if tg_op = 'INSERT' then
    perform log_campaign_activity(v_campaign, 'invoice.drafted', v_detail, new.sponsored_event_id, new.id);
    return new;
  end if;

  if new.status::text is distinct from old.status::text then
    case new.status::text
      when 'sent' then
        perform log_campaign_activity(v_campaign, 'invoice.sent', v_detail || jsonb_build_object('due_date', new.due_date),
          new.sponsored_event_id, new.id, coalesce(new.sent_by, auth.uid()));
      when 'paid' then
        perform log_campaign_activity(v_campaign, 'invoice.paid',
          v_detail || jsonb_build_object(
            'paid_source', new.paid_source,
            'paid_at', new.paid_at,
            'stripe_payment_intent_id', new.stripe_payment_intent_id,
            'stripe_charge_id', new.stripe_charge_id,
            'payment_method', new.payment_method_type),
          new.sponsored_event_id, new.id,
          case when new.paid_source = 'stripe' then null else coalesce(new.paid_by, auth.uid()) end,
          coalesce(new.paid_at, now()));
      when 'cancelled' then
        perform log_campaign_activity(v_campaign, 'invoice.cancelled', v_detail || jsonb_build_object('reason', new.cancel_reason),
          new.sponsored_event_id, new.id, coalesce(new.cancelled_by, auth.uid()));
      else
        perform log_campaign_activity(v_campaign, 'invoice.status_changed',
          v_detail || jsonb_build_object('from', old.status::text, 'to', new.status::text),
          new.sponsored_event_id, new.id);
    end case;
  end if;
  if coalesce(new.resend_count, 0) > coalesce(old.resend_count, 0) then
    perform log_campaign_activity(v_campaign, 'invoice.resent', v_detail || jsonb_build_object('resend_count', new.resend_count),
      new.sponsored_event_id, new.id, coalesce(new.last_resent_by, auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_invoices on invoices;
create trigger campaign_activity_invoices
  after insert or update on invoices
  for each row execute function campaign_activity_invoices();

create or replace function campaign_activity_refunds()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  i invoices;
begin
  select * into i from invoices where id = new.invoice_id;
  if not found then
    return new;
  end if;
  perform log_campaign_activity(
    coalesce(i.campaign_id, (select campaign_id from sponsored_events where id = i.sponsored_event_id)),
    'invoice.refunded',
    campaign_activity_invoice_detail(i) || jsonb_build_object(
      'refund_gbp', new.amount_gbp, 'reason', new.reason, 'method', new.method,
      'stripe_credit_note_id', new.stripe_credit_note_id),
    i.sponsored_event_id, i.id, coalesce(new.created_by, auth.uid()), new.created_at);
  return new;
end;
$$;

drop trigger if exists campaign_activity_refunds on invoice_refunds;
create trigger campaign_activity_refunds
  after insert on invoice_refunds
  for each row execute function campaign_activity_refunds();

-- Every Stripe webhook about one of our campaign invoices.
create or replace function campaign_activity_payment_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  i invoices;
begin
  if new.stripe_object_id is null then
    return new;
  end if;
  select * into i from invoices where stripe_invoice_id = new.stripe_object_id limit 1;
  if not found then
    return new;
  end if;
  perform log_campaign_activity(
    coalesce(i.campaign_id, (select campaign_id from sponsored_events where id = i.sponsored_event_id)),
    'stripe.webhook',
    jsonb_build_object('invoice', i.reference, 'type', new.type, 'stripe_event_id', new.stripe_event_id,
                       'stripe_invoice_id', new.stripe_object_id, 'mode', new.mode::text),
    i.sponsored_event_id, i.id, null, coalesce(new.received_at, now()));
  return new;
end;
$$;

drop trigger if exists campaign_activity_payment_events on payment_events;
create trigger campaign_activity_payment_events
  after insert on payment_events
  for each row execute function campaign_activity_payment_events();

-- Suggested events (sponsored_events of the campaign).
create or replace function campaign_activity_sponsored_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev jsonb := jsonb_build_object('event', new.name, 'event_reference', new.reference);
begin
  if new.campaign_id is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    perform log_campaign_activity(new.campaign_id, 'event.suggested',
      v_ev || jsonb_build_object('event_date', new.event_date, 'artist_profile_id', new.artist_profile_id),
      new.id);
    return new;
  end if;

  if new.brand_agreed and not coalesce(old.brand_agreed, false) then
    perform log_campaign_activity(new.campaign_id, 'event.brand_agreed', v_ev, new.id);
  elsif not new.brand_agreed and coalesce(old.brand_agreed, false) then
    perform log_campaign_activity(new.campaign_id, 'event.brand_agreement_cleared', v_ev, new.id);
  end if;
  if new.artist_agreed and not coalesce(old.artist_agreed, false) then
    perform log_campaign_activity(new.campaign_id, 'event.artist_agreed', v_ev, new.id);
  elsif not new.artist_agreed and coalesce(old.artist_agreed, false) then
    perform log_campaign_activity(new.campaign_id, 'event.artist_agreement_cleared', v_ev, new.id);
  end if;

  if new.status::text is distinct from old.status::text then
    if new.status::text = 'withdrawn' and new.cancelled_at is not null and old.cancelled_at is null then
      perform log_campaign_activity(new.campaign_id, 'event.cancelled',
        v_ev || jsonb_build_object('reason', new.cancel_reason), new.id, coalesce(new.cancelled_by, auth.uid()));
    else
      perform log_campaign_activity(new.campaign_id,
        case new.status::text
          when 'confirmed' then 'event.confirmed'
          when 'withdrawn' then 'event.withdrawn'
          when 'completed' then 'event.completed'
          else 'event.status_changed'
        end,
        v_ev || jsonb_build_object('from', old.status::text, 'to', new.status::text), new.id);
    end if;
  end if;

  if new.reward_codes_confirmed_at is not null and old.reward_codes_confirmed_at is null then
    perform log_campaign_activity(new.campaign_id, 'event.codes_confirmed', v_ev, new.id,
      null, coalesce(new.reward_codes_confirmed_by, auth.uid()), new.reward_codes_confirmed_at);
  elsif new.reward_codes_confirmed_at is null and old.reward_codes_confirmed_at is not null then
    perform log_campaign_activity(new.campaign_id, 'event.codes_reopened', v_ev, new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_sponsored_events on sponsored_events;
create trigger campaign_activity_sponsored_events
  after insert or update on sponsored_events
  for each row execute function campaign_activity_sponsored_events();

-- Artist fulfilment form.
create or replace function campaign_activity_fulfilment()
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
  if new.ready_at is not null and (tg_op = 'INSERT' or old.ready_at is distinct from new.ready_at) then
    perform log_campaign_activity(se.campaign_id, 'fulfilment.sent', v_ev, se.id, null,
      coalesce(new.ready_by, auth.uid()));
  end if;
  if new.artist_ack_at is not null and (tg_op = 'INSERT' or old.artist_ack_at is null) then
    perform log_campaign_activity(se.campaign_id, 'fulfilment.artist_consented', v_ev, se.id, null,
      coalesce(auth.uid(), se.artist_profile_id), new.artist_ack_at);
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_fulfilment on sponsored_event_fulfilment;
create trigger campaign_activity_fulfilment
  after insert or update on sponsored_event_fulfilment
  for each row execute function campaign_activity_fulfilment();

-- Surveys of the campaign.
create or replace function campaign_activity_surveys()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_s jsonb := jsonb_build_object('survey', new.title, 'kind', new.kind::text);
begin
  if new.campaign_id is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    perform log_campaign_activity(new.campaign_id, 'survey.created', v_s, null, null,
      coalesce(new.created_by, auth.uid()));
    return new;
  end if;
  if new.status::text is distinct from old.status::text then
    perform log_campaign_activity(new.campaign_id,
      case new.status::text
        when 'published' then 'survey.published'
        when 'archived' then 'survey.archived'
        when 'draft' then 'survey.unpublished'
        else 'survey.status_changed'
      end,
      v_s || jsonb_build_object('from', old.status::text, 'to', new.status::text));
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_surveys on survey_templates;
create trigger campaign_activity_surveys
  after insert or update on survey_templates
  for each row execute function campaign_activity_surveys();

-- Cancellation requests from either party.
create or replace function campaign_activity_cancel_requests()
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
    perform log_campaign_activity(se.campaign_id, 'event.cancellation_requested',
      v_ev || jsonb_build_object('requester_role', new.requester_role, 'reason', new.reason),
      se.id, null, coalesce(new.requested_by, auth.uid()), new.created_at);
  elsif new.status is distinct from old.status and new.status = 'declined' then
    perform log_campaign_activity(se.campaign_id, 'event.cancellation_declined',
      v_ev || jsonb_build_object('admin_note', new.admin_note),
      se.id, null, coalesce(new.decided_by, auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_activity_cancel_requests on sponsored_event_cancellation_requests;
create trigger campaign_activity_cancel_requests
  after insert or update on sponsored_event_cancellation_requests
  for each row execute function campaign_activity_cancel_requests();

-- 5 ---------------------------------------------------------------------------
-- One-time backfill from what the existing columns still hold. Runs only while
-- there are no backfilled rows, so re-applying this file is harmless.
do $$
begin
  if exists (select 1 from campaign_activity where backfilled) then
    return;
  end if;

  -- Campaigns.
  perform log_campaign_activity(c.id, 'campaign.created',
            jsonb_build_object('reference', c.reference), null, null, null, c.created_at, true)
    from campaigns c;
  perform log_campaign_activity(r.converted_campaign_id, 'campaign.converted_from_request',
            jsonb_build_object('request_id', r.id, 'request_submitted_at', r.created_at),
            null, null, null, c.created_at, true)
    from campaign_intake_requests r join campaigns c on c.id = r.converted_campaign_id;
  perform log_campaign_activity(c.id, 'campaign.payment_waived',
            jsonb_build_object('reason', c.payment_waived_reason), null, null, c.payment_waived_by, c.payment_waived_at, true)
    from campaigns c where c.payment_waived_at is not null;
  perform log_campaign_activity(c.id, 'campaign.opening_set',
            jsonb_build_object('opens_at', c.opens_at, 'reason', c.open_override_reason),
            null, null, c.opened_by, c.opens_at, true)
    from campaigns c where c.opens_at is not null;
  perform log_campaign_activity(e.campaign_id, 'campaign.status_changed',
            jsonb_build_object('from', e.from_status::text, 'to', e.to_status::text, 'reason', e.reason, 'note', e.note),
            null, null, e.created_by, e.created_at, true)
    from campaign_status_events e;

  -- Order forms (latest state only — earlier sends/requests were overwritten).
  perform log_campaign_activity(f.campaign_id, 'order_form.created', jsonb_build_object('order_form', f.reference),
            null, null, f.created_by, f.created_at, true)
    from campaign_order_forms f;
  perform log_campaign_activity(f.campaign_id, 'order_form.sent', jsonb_build_object('order_form', f.reference),
            null, null, f.sent_by, f.sent_at, true)
    from campaign_order_forms f where f.sent_at is not null;
  perform log_campaign_activity(f.campaign_id, 'order_form.changes_requested',
            jsonb_build_object('order_form', f.reference, 'note', f.changes_requested_note),
            null, null, null, f.changes_requested_at, true)
    from campaign_order_forms f where f.changes_requested_at is not null;
  perform log_campaign_activity(f.campaign_id, 'order_form.approved',
            jsonb_build_object('order_form', f.reference, 'details_approved', f.consent_details_approved,
                               'terms_accepted', f.consent_terms_accepted),
            null, null, f.approved_by, f.approved_at, true)
    from campaign_order_forms f where f.approved_at is not null;

  -- Invoices.
  perform log_campaign_activity(x.cid, 'invoice.drafted', campaign_activity_invoice_detail(x.i),
            (x.i).sponsored_event_id, (x.i).id, null, (x.i).created_at, true)
    from (select i, coalesce(i.campaign_id, se.campaign_id) cid
            from invoices i left join sponsored_events se on se.id = i.sponsored_event_id) x
    where x.cid is not null;
  perform log_campaign_activity(x.cid, 'invoice.sent',
            campaign_activity_invoice_detail(x.i) || jsonb_build_object('due_date', (x.i).due_date),
            (x.i).sponsored_event_id, (x.i).id, (x.i).sent_by, (x.i).sent_at, true)
    from (select i, coalesce(i.campaign_id, se.campaign_id) cid
            from invoices i left join sponsored_events se on se.id = i.sponsored_event_id) x
    where x.cid is not null and (x.i).sent_at is not null;
  perform log_campaign_activity(x.cid, 'invoice.resent',
            campaign_activity_invoice_detail(x.i) || jsonb_build_object('resend_count', (x.i).resend_count),
            (x.i).sponsored_event_id, (x.i).id, (x.i).last_resent_by, (x.i).last_resent_at, true)
    from (select i, coalesce(i.campaign_id, se.campaign_id) cid
            from invoices i left join sponsored_events se on se.id = i.sponsored_event_id) x
    where x.cid is not null and (x.i).last_resent_at is not null;
  perform log_campaign_activity(x.cid, 'invoice.paid',
            campaign_activity_invoice_detail(x.i) || jsonb_build_object('paid_source', (x.i).paid_source, 'paid_at', (x.i).paid_at),
            (x.i).sponsored_event_id, (x.i).id,
            case when (x.i).paid_source = 'stripe' then null else (x.i).paid_by end, (x.i).paid_at, true)
    from (select i, coalesce(i.campaign_id, se.campaign_id) cid
            from invoices i left join sponsored_events se on se.id = i.sponsored_event_id) x
    where x.cid is not null and (x.i).paid_at is not null;
  perform log_campaign_activity(x.cid, 'invoice.cancelled',
            campaign_activity_invoice_detail(x.i) || jsonb_build_object('reason', (x.i).cancel_reason),
            (x.i).sponsored_event_id, (x.i).id, (x.i).cancelled_by, (x.i).cancelled_at, true)
    from (select i, coalesce(i.campaign_id, se.campaign_id) cid
            from invoices i left join sponsored_events se on se.id = i.sponsored_event_id) x
    where x.cid is not null and (x.i).cancelled_at is not null;
  perform log_campaign_activity(coalesce(i.campaign_id, se.campaign_id), 'invoice.refunded',
            campaign_activity_invoice_detail(i) || jsonb_build_object(
              'refund_gbp', r.amount_gbp, 'reason', r.reason, 'method', r.method,
              'stripe_credit_note_id', r.stripe_credit_note_id),
            i.sponsored_event_id, i.id, r.created_by, r.created_at, true)
    from invoice_refunds r join invoices i on i.id = r.invoice_id
    left join sponsored_events se on se.id = i.sponsored_event_id;
  perform log_campaign_activity(coalesce(i.campaign_id, se.campaign_id), 'stripe.webhook',
            jsonb_build_object('invoice', i.reference, 'type', p.type, 'stripe_event_id', p.stripe_event_id,
                               'stripe_invoice_id', p.stripe_object_id, 'mode', p.mode::text),
            i.sponsored_event_id, i.id, null, p.received_at, true)
    from payment_events p join invoices i on i.stripe_invoice_id = p.stripe_object_id
    left join sponsored_events se on se.id = i.sponsored_event_id;

  -- Suggested events (agreed / confirmed / plain withdrawals were never timed).
  perform log_campaign_activity(se.campaign_id, 'event.suggested',
            jsonb_build_object('event', se.name, 'event_reference', se.reference, 'event_date', se.event_date),
            se.id, null, null, se.created_at, true)
    from sponsored_events se where se.campaign_id is not null;
  perform log_campaign_activity(se.campaign_id, 'event.cancelled',
            jsonb_build_object('event', se.name, 'event_reference', se.reference, 'reason', se.cancel_reason),
            se.id, null, se.cancelled_by, se.cancelled_at, true)
    from sponsored_events se where se.campaign_id is not null and se.cancelled_at is not null;
  perform log_campaign_activity(se.campaign_id, 'event.codes_confirmed',
            jsonb_build_object('event', se.name, 'event_reference', se.reference),
            se.id, null, se.reward_codes_confirmed_by, se.reward_codes_confirmed_at, true)
    from sponsored_events se where se.campaign_id is not null and se.reward_codes_confirmed_at is not null;
  perform log_campaign_activity(se.campaign_id, 'event.cancellation_requested',
            jsonb_build_object('event', se.name, 'event_reference', se.reference,
                               'requester_role', q.requester_role, 'reason', q.reason),
            se.id, null, q.requested_by, q.created_at, true)
    from sponsored_event_cancellation_requests q join sponsored_events se on se.id = q.sponsored_event_id
    where se.campaign_id is not null;
  perform log_campaign_activity(se.campaign_id, 'event.cancellation_declined',
            jsonb_build_object('event', se.name, 'event_reference', se.reference, 'admin_note', q.admin_note),
            se.id, null, q.decided_by, q.decided_at, true)
    from sponsored_event_cancellation_requests q join sponsored_events se on se.id = q.sponsored_event_id
    where se.campaign_id is not null and q.status = 'declined' and q.decided_at is not null;

  -- Fulfilment forms. Consent history survives in consent_records (one row
  -- per consent per type), so use that rather than the latest artist_ack_at.
  perform log_campaign_activity(se.campaign_id, 'fulfilment.sent',
            jsonb_build_object('event', se.name, 'event_reference', se.reference),
            se.id, null, f.ready_by, f.ready_at, true)
    from sponsored_event_fulfilment f join sponsored_events se on se.id = f.sponsored_event_id
    where se.campaign_id is not null and f.ready_at is not null;
  perform log_campaign_activity(se.campaign_id, 'fulfilment.artist_consented',
            jsonb_build_object('event', se.name, 'event_reference', se.reference),
            se.id, null, cr.profile_id, cr.recorded_at, true)
    from consent_records cr
    join sponsored_events se on se.id = (cr.context ->> 'sponsored_event_id')::uuid
    where cr.consent_type = 'fulfilment_terms' and cr.granted and se.campaign_id is not null;

  -- Surveys.
  perform log_campaign_activity(t.campaign_id, 'survey.created',
            jsonb_build_object('survey', t.title, 'kind', t.kind::text), null, null, t.created_by, t.created_at, true)
    from survey_templates t where t.campaign_id is not null;
  perform log_campaign_activity(t.campaign_id, 'survey.published',
            jsonb_build_object('survey', t.title, 'kind', t.kind::text), null, null, null, t.published_at, true)
    from survey_templates t where t.campaign_id is not null and t.published_at is not null;
end;
$$;
