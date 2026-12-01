-- =============================================================================
-- 0138 — Brands get their survey data once the survey closes (client, 1 Dec).
--
-- The admin's Reporting & analysis view — results per question, the
-- one-row-per-respondent CSV and the question summary — now reaches the
-- campaign's brand too, with nothing that identifies anyone:
--
--   * Available when the survey CLOSES (the same rule as the automatic report,
--     survey_close_reason_now(), 0127: pre-event once the event day ended,
--     post-event once the campaign is completed/closed, or archived / event
--     cancelled) — or earlier when an admin SHARES it
--     (survey_templates.brand_shared_at). Until then the brand's results page
--     is locked too (client decision): no per-question figures at all.
--   * Never below 5 passed responses, so nobody can be singled out.
--   * The brand file: passed responses only; response reference, submitted
--     DATE, time taken, questions answered, the Demographics columns and the
--     answers. No Person ID (the cross-survey pseudonym — client decision), no
--     source, no quality score/status, no code or over-limit flags, no
--     attention-check or hidden-field answers. Open and "Other" text arrive
--     already masked by survey_mask_pii() (0094).
--   * Every brand download is written to admin_audit_log.
--
-- survey_export_rows() keeps its exact output for admins and the report
-- worker; its body moves into survey_export_rows_core(), which nobody can
-- call directly. Re-runnable.
-- =============================================================================

alter table public.survey_templates
  add column if not exists brand_shared_at   timestamptz,
  add column if not exists brand_shared_by   uuid references public.profiles (id) on delete set null,
  add column if not exists brand_notified_at timestamptz;

comment on column public.survey_templates.brand_shared_at is
  'An admin shared this survey''s data with the campaign brand before it closed (0138).';
comment on column public.survey_templates.brand_notified_at is
  'When the brand was told its survey data is available — once per survey (0138).';

-- -----------------------------------------------------------------------------
-- 1. The export body, callable only from the checked wrappers.
-- -----------------------------------------------------------------------------
create or replace function public.survey_export_rows_core(
  p_template_id uuid,
  p_after_no bigint default 0,
  p_limit int default 500,
  p_include_rejected boolean default false,
  p_passed_only boolean default false
)
returns table (
  respondent_no      bigint,
  reference          text,
  person_key         text,
  source             text,
  started_at         timestamptz,
  submitted_at       timestamptz,
  duration_seconds   int,
  questions_answered int,
  quality_status     text,
  quality_score      int,
  age_band           text,
  gender             text,
  country            text,
  income_band        text,
  over_limit         boolean,
  got_code           boolean,
  answers            jsonb,
  answer_seconds     jsonb
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_salt text;
begin
  -- No access check here: only the wrappers below (each with its own
  -- check) can run this; nobody is granted it directly.
  select s.salt into v_salt from survey_export_secret s where s.id;

  return query
  select r.respondent_no,
         r.reference,
         -- Same person -> same key across surveys (links pre and post), never
         -- reversible to who they are without the database's own salt.
         'PER-' || upper(substr(encode(sha256(convert_to(
           v_salt || coalesce(p.audience_profile_id::text, r.respondent_profile_id::text, lower(r.respondent_email), r.id::text),
           'UTF8')), 'hex'), 1, 10)),
         case when r.participation_id is null then 'public link' else 'event participant' end,
         r.started_at,
         r.submitted_at,
         greatest(extract(epoch from (r.submitted_at - r.started_at)), 0)::int,
         coalesce(ans.answered, 0)::int,
         r.quality_status,
         r.quality_score,
         coalesce(
           demo.age,
           case
             when am.date_of_birth is null then null
             when date_part('year', age(r.submitted_at::date, am.date_of_birth)) < 18 then 'Under 18'
             when date_part('year', age(r.submitted_at::date, am.date_of_birth)) < 25 then '18-24'
             when date_part('year', age(r.submitted_at::date, am.date_of_birth)) < 35 then '25-34'
             when date_part('year', age(r.submitted_at::date, am.date_of_birth)) < 45 then '35-44'
             when date_part('year', age(r.submitted_at::date, am.date_of_birth)) < 55 then '45-54'
             when date_part('year', age(r.submitted_at::date, am.date_of_birth)) < 65 then '55-64'
             else '65+'
           end,
           r.age_range),
         coalesce(demo.gender, am.gender),
         coalesce(demo.country, am.country_of_residence),
         demo.income,
         r.over_capacity,
         survey_response_has_code(r.id),
         coalesce(ans.answers, '{}'::jsonb),
         coalesce(ans.seconds, '{}'::jsonb)
    from survey_responses r
    left join participations p on p.id = r.participation_id
    left join audience_members am on am.profile_id = coalesce(p.audience_profile_id, r.respondent_profile_id)
    -- The Demographics preset questions (0130): the chosen option's label, by kind.
    left join lateral (
      select max(d.lbl) filter (where d.kind = 'age')     as age,
             max(d.lbl) filter (where d.kind = 'gender')  as gender,
             max(d.lbl) filter (where d.kind = 'country') as country,
             max(d.lbl) filter (where d.kind = 'income')  as income
        from (
          select q.config->>'demographic' as kind,
                 coalesce(
                   (select o->>'label'
                      from jsonb_array_elements(coalesce(q.options, '[]'::jsonb)) o
                     where o->>'value' = a.value #>> '{}'
                     limit 1),
                   a.value #>> '{}') as lbl
            from survey_answers a
            join survey_questions q on q.id = a.question_id
           where a.response_id = r.id
             and q.config ? 'demographic'
             and jsonb_typeof(a.value) = 'string'
        ) d
    ) demo on true
    left join lateral (
      -- Open text is masked on the way out (#54): emails, phones, NI
      -- numbers, postcodes, card numbers and links never leave in an
      -- export, so they never reach a spreadsheet or the AI analysis.
      select jsonb_object_agg(
               a.question_id::text,
               case
                 when q.type in ('short_text', 'long_text') and jsonb_typeof(a.value) = 'string'
                   then to_jsonb(survey_mask_pii(a.value #>> '{}'))
                 else a.value
               end)
               || coalesce(
                    jsonb_object_agg(a.question_id::text || ':other', to_jsonb(survey_mask_pii(a.other_text)))
                      filter (where a.other_text is not null),
                    '{}'::jsonb) as answers,
             jsonb_object_agg(a.question_id::text,
               round(extract(epoch from (a.answered_at - a.shown_at))::numeric, 1))
               filter (where a.shown_at is not null and a.answered_at >= a.shown_at) as seconds,
             count(*) filter (
               where jsonb_typeof(a.value) <> 'null'
                 and not (jsonb_typeof(a.value) = 'string' and btrim(a.value #>> '{}') = '')
                 and not (jsonb_typeof(a.value) = 'array' and jsonb_array_length(a.value) = 0)
             ) as answered
        from survey_answers a
        join survey_questions q on q.id = a.question_id
       where a.response_id = r.id
         and q.type <> 'hidden_field'   -- identity never leaves in an export
    ) ans on true
   where r.template_id = p_template_id
     and r.respondent_no > coalesce(p_after_no, 0)
     and (p_include_rejected or r.quality_status <> 'reject')
     and (not p_passed_only or r.quality_status = 'pass')
   order by r.respondent_no
   limit least(greatest(coalesce(p_limit, 500), 1), 1000);
end;
$$;
revoke all on function public.survey_export_rows_core(uuid, bigint, int, boolean, boolean) from public, anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. The admin / report-worker export: unchanged output.
-- -----------------------------------------------------------------------------
create or replace function survey_export_rows(
  p_template_id uuid,
  p_after_no bigint default 0,
  p_limit int default 500,
  p_include_rejected boolean default false
)
returns table (
  respondent_no      bigint,
  reference          text,
  person_key         text,
  source             text,
  started_at         timestamptz,
  submitted_at       timestamptz,
  duration_seconds   int,
  questions_answered int,
  quality_status     text,
  quality_score      int,
  age_band           text,
  gender             text,
  country            text,
  income_band        text,
  over_limit         boolean,
  got_code           boolean,
  answers            jsonb,
  answer_seconds     jsonb
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  -- Admins, or the service role (the automatic survey report worker, 0127 —
  -- it runs from a cron with no admin session).
  if not (is_admin() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'Only admins can export survey responses.' using errcode = '42501';
  end if;
  return query
  select * from survey_export_rows_core(p_template_id, p_after_no, p_limit, p_include_rejected, false);
end;
$$;
revoke all on function survey_export_rows(uuid, bigint, int, boolean) from public, anon;
grant execute on function survey_export_rows(uuid, bigint, int, boolean) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 3. Is this survey's data available to the caller's brand?
--    null when the caller isn't the campaign's brand (or an admin).
-- -----------------------------------------------------------------------------
create or replace function public.brand_survey_data_status(p_template_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_t       record;
  v_reason  text;
  v_passed  int;
begin
  select t.id, t.kind, t.status, t.campaign_id, t.brand_shared_at into v_t
    from survey_templates t
   where t.id = p_template_id and t.status in ('published', 'archived') and t.campaign_id is not null;
  if not found then
    return null;
  end if;
  if not (
    is_admin()
    or exists (
      select 1 from campaigns c join brands b on b.id = c.brand_id
       where c.id = v_t.campaign_id and b.profile_id = auth.uid()
    )
  ) then
    return null;
  end if;

  v_reason := survey_close_reason_now(p_template_id);
  select count(*) into v_passed
    from survey_responses r where r.template_id = p_template_id and r.quality_status = 'pass';

  return jsonb_build_object(
    'available', v_reason is not null or v_t.brand_shared_at is not null,
    'close_reason', v_reason,
    'shared_at', v_t.brand_shared_at,
    'passed', v_passed,
    'min_responses', 5,
    'kind', v_t.kind
  );
end;
$$;
revoke all on function public.brand_survey_data_status(uuid) from public, anon;
grant execute on function public.brand_survey_data_status(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 4. The survey's questions as the brand's file needs them (no attention
--    checks, hidden fields or Demographics presets — those are columns).
-- -----------------------------------------------------------------------------
create or replace function public.brand_survey_questions(p_template_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_access jsonb;
begin
  v_access := brand_survey_data_status(p_template_id);
  if v_access is null or not (is_admin() or (v_access->>'available')::boolean) then
    return null;
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', q.id,
             'order_index', q.order_index,
             'type', q.type,
             'prompt', q.prompt,
             'options', (select coalesce(jsonb_agg(jsonb_build_object('label', o->>'label', 'value', o->>'value')), '[]'::jsonb)
                           from jsonb_array_elements(coalesce(q.options, '[]'::jsonb)) o),
             'config', jsonb_strip_nulls(jsonb_build_object(
                         'group_prompt', q.config->'group_prompt',
                         'other_label', q.config->'other_label',
                         'na_label', q.config->'na_label',
                         'min', q.config->'min', 'max', q.config->'max', 'step', q.config->'step'))
           ) order by q.order_index), '[]'::jsonb)
      from survey_questions q
     where q.template_id = p_template_id
       and q.type not in ('hidden_field', 'attention_check')
       and not (q.config ? 'demographic')
  );
end;
$$;
revoke all on function public.brand_survey_questions(uuid) from public, anon;
grant execute on function public.brand_survey_questions(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. The brand's one-row-per-respondent rows.
-- -----------------------------------------------------------------------------
create or replace function public.brand_survey_export_rows(
  p_template_id uuid,
  p_after_no bigint default 0,
  p_limit int default 500
)
returns table (
  respondent_no      bigint,
  reference          text,
  submitted_on       date,
  duration_seconds   int,
  questions_answered int,
  age_band           text,
  gender             text,
  country            text,
  income_band        text,
  answers            jsonb
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_access jsonb;
begin
  v_access := brand_survey_data_status(p_template_id);
  if v_access is null or not (is_admin() or (v_access->>'available')::boolean) then
    raise exception 'This survey''s data isn''t available yet.' using errcode = '42501';
  end if;
  if (v_access->>'passed')::int < (v_access->>'min_responses')::int then
    return;   -- under 5 passed responses: nothing, so nobody can be singled out
  end if;

  return query
  select x.respondent_no,
         x.reference,
         (x.submitted_at at time zone 'Europe/London')::date,
         x.duration_seconds,
         x.questions_answered,
         x.age_band,
         x.gender,
         x.country,
         x.income_band,
         -- Attention-check answers are quality plumbing, not opinions.
         coalesce((
           select jsonb_object_agg(e.key, e.value)
             from jsonb_each(x.answers) e
            where not exists (
              select 1 from survey_questions q
               where q.id::text = split_part(e.key, ':', 1) and q.type = 'attention_check')
         ), '{}'::jsonb)
    from survey_export_rows_core(p_template_id, p_after_no, p_limit, false, true) x;
end;
$$;
revoke all on function public.brand_survey_export_rows(uuid, bigint, int) from public, anon;
grant execute on function public.brand_survey_export_rows(uuid, bigint, int) to authenticated;

-- -----------------------------------------------------------------------------
-- 6. Audit: every brand download.
-- -----------------------------------------------------------------------------
create or replace function public.log_brand_survey_download(p_template_id uuid, p_file text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_access jsonb;
begin
  v_access := brand_survey_data_status(p_template_id);
  if v_access is null or not (is_admin() or (v_access->>'available')::boolean) then
    raise exception 'This survey''s data isn''t available yet.' using errcode = '42501';
  end if;
  insert into admin_audit_log (actor_id, action, target_type, target_id, detail)
  values (auth.uid(), 'brand.survey_download', 'survey_template', p_template_id::text,
          jsonb_build_object('file', left(coalesce(p_file, ''), 40), 'passed', v_access->'passed'));
end;
$$;
revoke all on function public.log_brand_survey_download(uuid, text) from public, anon;
grant execute on function public.log_brand_survey_download(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 7. The brand's results page and per-question reach wait for the same rule.
-- -----------------------------------------------------------------------------
create or replace function public.brand_survey_results(p_template_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_t        record;
  v_stats    record;
  v_counted  int;
  v_min      constant int := 5;   -- below this, per-question results could single people out
  v_questions jsonb;
  v_access   jsonb;
  v_open     boolean;
begin
  select t.id, t.title, t.kind, t.status, t.campaign_id into v_t
    from survey_templates t
   where t.id = p_template_id and t.status in ('published', 'archived');
  if not found then
    return null;
  end if;
  if not (
    is_admin()
    or exists (
      select 1 from campaigns c join brands b on b.id = c.brand_id
       where c.id = v_t.campaign_id and b.profile_id = auth.uid()
    )
  ) then
    return null;
  end if;

  -- 0138: a brand sees per-question results only once its data is
  -- available (the survey closed, or an admin shared it early).
  v_access := brand_survey_data_status(p_template_id);
  v_open := is_admin() or coalesce((v_access->>'available')::boolean, false);

  select * into v_stats from survey_template_stats where template_id = p_template_id;
  v_counted := coalesce(v_stats.pending_count, 0) + coalesce(v_stats.pass_count, 0) + coalesce(v_stats.review_count, 0);

  if v_counted >= v_min and v_open then
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', q.id,
             'order_index', q.order_index,
             'type', q.type,
             'prompt', q.prompt,
             'options', (select coalesce(jsonb_agg(jsonb_build_object('label', o->>'label', 'value', o->>'value')), '[]'::jsonb)
                           from jsonb_array_elements(coalesce(q.options, '[]'::jsonb)) o),
             'config', jsonb_build_object('min', q.config->'min', 'max', q.config->'max', 'step', q.config->'step', 'na_label', q.config->'na_label'),
             'answered_count', coalesce(s.answered_count, 0),
             'num_count', coalesce(s.num_count, 0),
             'num_sum', coalesce(s.num_sum, 0),
             'num_sumsq', coalesce(s.num_sumsq, 0),
             'na_count', coalesce(s.na_count, 0),
             'option_counts', coalesce(s.option_counts, '{}'::jsonb),
             'rank_sums', coalesce(s.rank_sums, '{}'::jsonb)
           ) order by q.order_index), '[]'::jsonb)
      into v_questions
      from survey_questions q
      left join survey_question_stats s on s.question_id = q.id
     where q.template_id = p_template_id
       -- Open text can carry names / numbers people typed; attention checks
       -- and hidden fields are quality / identity plumbing. None go to brands.
       and q.type in ('single_choice', 'multiple_choice', 'dropdown', 'yes_no', 'scale', 'number', 'ranking');
  end if;

  return jsonb_build_object(
    'title', v_t.title,
    'kind', v_t.kind,
    'status', v_t.status,
    'counted', v_counted,
    'min_responses', v_min,
    'last_response_at', v_stats.last_response_at,
    'questions', coalesce(v_questions, '[]'::jsonb),
    'locked', not v_open,
    'close_reason', v_access->>'close_reason',
    'shared_at', v_access->>'shared_at'
  );
end;
$$;
revoke all on function public.brand_survey_results(uuid) from public, anon;
grant execute on function public.brand_survey_results(uuid) to authenticated;

create or replace function public.survey_question_reach(p_template_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_campaign uuid;
  v_counted  int;
  v_result   jsonb;
begin
  select t.campaign_id into v_campaign from survey_templates t where t.id = p_template_id;
  if not found then
    return null;
  end if;

  if not is_admin() then
    if not exists (
      select 1 from campaigns c join brands b on b.id = c.brand_id
       where c.id = v_campaign and b.profile_id = auth.uid()
    ) then
      return null;
    end if;
    select count(*) into v_counted
      from survey_responses r
     where r.template_id = p_template_id and r.quality_status <> 'reject';
    if v_counted < 5 then
      return null;
    end if;
    -- 0138: nothing per question until the brand's data is available.
    if not coalesce((brand_survey_data_status(p_template_id)->>'available')::boolean, false) then
      return null;
    end if;
  end if;

  -- No logic anywhere in the survey: every question reached everyone.
  if not exists (
    select 1 from survey_questions q
     where q.template_id = p_template_id
       and jsonb_typeof(q.config->'logic') = 'array'
       and jsonb_array_length(q.config->'logic') > 0
  ) then
    return null;
  end if;

  with responses as (
    select r.id,
           coalesce((
             select jsonb_agg(jsonb_build_object('question_id', a.question_id, 'value', a.value))
               from survey_answers a
              where a.response_id = r.id
           ), '[]'::jsonb) as answers
      from survey_responses r
     where r.template_id = p_template_id
       and r.quality_status <> 'reject'
  ),
  shown as (
    select unnest(survey_path_question_ids(p_template_id, answers)) as question_id
      from responses
  )
  select coalesce(jsonb_object_agg(question_id, n), '{}'::jsonb)
    into v_result
    from (select question_id, count(*) as n from shown group by question_id) s;

  return v_result;
end;
$$;
revoke all on function public.survey_question_reach(uuid) from public, anon;
grant execute on function public.survey_question_reach(uuid) to authenticated;


-- -----------------------------------------------------------------------------
-- 8. Notification: tell the brand its survey data is ready.
-- -----------------------------------------------------------------------------
insert into public.notification_events (key, name, description, category, audience, variables, sort_order) values
  ('brand.survey_data_ready', 'Survey data ready',
   'A campaign survey closed (or the team shared it early): the brand can now see its results and download the anonymised data.',
   'brand', 'The brand', '{user_name,survey_title,campaign_reference}', 246)
on conflict (key) do nothing;

insert into public.notification_settings (event_key, email_button)
select key, true from public.notification_events where key = 'brand.survey_data_ready'
on conflict (event_key) do nothing;

insert into public.notification_templates (event_key, channel, subject, body)
select v.event_key, v.channel, v.subject, v.body
  from (values
    ('brand.survey_data_ready', 'in_app', 'Survey results ready: {{survey_title}}',
     'The results of "{{survey_title}}" ({{campaign_reference}}) are ready — see them question by question and download the anonymised data.'),
    ('brand.survey_data_ready', 'email', 'Your survey results are ready · Live·En·Synergy',
     'Hi {{user_name}},' || chr(10) || chr(10) ||
     'The results of "{{survey_title}}" ({{campaign_reference}}) are ready. You can see them question by question and download the anonymised responses as a spreadsheet — no names or contact details, ever.' || chr(10) || chr(10) ||
     '— The Live·En·Synergy team')
  ) as v(event_key, channel, subject, body)
 where not exists (select 1 from public.notification_templates t where t.event_key = v.event_key and t.channel = v.channel);
