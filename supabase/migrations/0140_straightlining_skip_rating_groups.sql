-- =============================================================================
-- 0140 — Straight-lining ignores multi-rating rows (Testing notes 6 Dec 2026).
--
-- A multi-rating question ("Rate each of the following: Sound / Lighting /
-- Venue", FB-00028) is stored as one scale question per row, sharing
-- config.group_id. The straight-lining signal (score_survey_response, last
-- re-declared in 0041) counted every scale/number answer, so someone who
-- honestly rated every row 5 scored "failed" on straight-lining and could land
-- in review or be declined. Client decision (9 Dec): rows of a multi-rating
-- question don't count towards straight-lining at all; separate rating and
-- number questions still do. Nothing else in the scoring changes — this is
-- 0041's function with the three straight-lining queries filtered.
--
-- Only responses scored from now on are affected; a response already in
-- review can be approved by hand. The argument list is unchanged, so
-- `create or replace` keeps the existing grants. Re-runnable.
-- =============================================================================

create or replace function score_survey_response(p_response_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_response      record;
  v_template_id   uuid;

  v_ct_weight numeric; v_ac_weight numeric; v_sl_weight numeric; v_co_weight numeric;
  v_ot_weight numeric; v_qc_weight numeric; v_dd_weight numeric; v_bh_weight numeric;
  v_fr_weight numeric;

  v_ct_question_count int;
  v_ct_prior_count    int;
  v_ct_total_seconds  numeric;
  v_ct_floor          numeric;
  v_ct_median         numeric;
  v_ct_reference      numeric;
  v_ct_ratio          numeric;
  v_ct_severity       numeric := 0;
  v_ct_evidence       text;

  v_ac_applicable boolean := false;
  v_ac_total      int := 0;
  v_ac_failed     int := 0;
  v_ac_severity   numeric := 0;
  v_ac_evidence   text;

  v_sl_applicable boolean := false;
  v_sl_total      int := 0;
  v_sl_answered   int := 0;
  v_sl_distinct   int := 0;
  v_sl_severity   numeric := 0;
  v_sl_evidence   text;

  v_co_applicable boolean := false;
  v_co_total      int := 0;
  v_co_triggered  int := 0;
  v_co_severity   numeric := 0;
  v_co_evidence   text;

  v_ot_applicable boolean := false;
  v_ot_answered   int := 0;
  v_ot_poor       int := 0;
  v_ot_severity   numeric := 0;
  v_ot_evidence   text;

  v_qc_applicable boolean := false;
  v_qc_capable    int := 0;
  v_qc_answered   int := 0;
  v_qc_optout     int := 0;
  v_qc_severity   numeric := 0;
  v_qc_evidence   text;

  v_dd_applicable boolean := false;
  v_dd_email      text;
  v_dd_phone      text;
  v_dd_match_id   uuid;
  v_dd_severity   numeric := 0;
  v_dd_evidence   text;

  v_signals          jsonb := '{}'::jsonb;
  v_applicable_total numeric := 0;
  v_penalty_total    numeric := 0;
  v_score            int;
  v_status           text;
begin
  select * into v_response from survey_responses where id = p_response_id for update;
  if not found then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  if not (
    is_admin()
    or v_response.participation_id is null
    or exists (
      select 1 from participations p
      where p.id = v_response.participation_id and p.audience_profile_id = auth.uid()
    )
  ) then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  if v_response.quality_status <> 'pending' then
    return jsonb_build_object('outcome', 'already_scored', 'quality_status', v_response.quality_status);
  end if;

  v_template_id := v_response.template_id;

  select weight into v_ct_weight from survey_quality_weights where signal_key = 'completion_time';
  select weight into v_ac_weight from survey_quality_weights where signal_key = 'attention_checks';
  select weight into v_sl_weight from survey_quality_weights where signal_key = 'straight_lining';
  select weight into v_co_weight from survey_quality_weights where signal_key = 'contradictions';
  select weight into v_ot_weight from survey_quality_weights where signal_key = 'open_text_quality';
  select weight into v_qc_weight from survey_quality_weights where signal_key = 'question_coverage';
  select weight into v_dd_weight from survey_quality_weights where signal_key = 'duplicate_detection';
  select weight into v_bh_weight from survey_quality_weights where signal_key = 'behaviour';
  select weight into v_fr_weight from survey_quality_weights where signal_key = 'fraud_signals';

  -- ---- 1. completion_time — always applicable ----
  select count(*) into v_ct_question_count
  from survey_questions where template_id = v_template_id and type <> 'hidden_field';

  v_ct_total_seconds := extract(epoch from (v_response.submitted_at - v_response.started_at));
  v_ct_floor := greatest(20, v_ct_question_count * 4);

  select count(*) into v_ct_prior_count
  from survey_responses where template_id = v_template_id and id <> p_response_id;

  if v_ct_prior_count >= 5 then
    select percentile_cont(0.5) within group (
      order by extract(epoch from (submitted_at - started_at))
    ) into v_ct_median
    from survey_responses
    where template_id = v_template_id and id <> p_response_id;
  end if;

  v_ct_reference := coalesce(v_ct_median, v_ct_floor);
  if v_ct_reference > 0 then
    v_ct_ratio := v_ct_total_seconds / v_ct_reference;
    v_ct_severity := greatest(0, least(1, (1 - v_ct_ratio) * 1.5));
  end if;
  v_ct_evidence := format(
    '%s sec total · reference %s sec (%s)',
    round(v_ct_total_seconds), round(v_ct_reference),
    case when v_ct_median is not null then format('template median, n=%s', v_ct_prior_count) else 'floor estimate' end
  );

  -- ---- 2. attention_checks ----
  select count(*) into v_ac_total
  from survey_questions where template_id = v_template_id and type = 'attention_check';
  v_ac_applicable := v_ac_total > 0;

  if v_ac_applicable then
    select count(*) into v_ac_failed
    from survey_questions q
    join survey_answers a on a.question_id = q.id and a.response_id = p_response_id
    where q.template_id = v_template_id and q.type = 'attention_check'
      and (a.value #>> '{}') is distinct from (q.config->>'expected_answer');
    v_ac_severity := v_ac_failed::numeric / v_ac_total;
    v_ac_evidence := format('%s of %s attention check(s) failed', v_ac_failed, v_ac_total);
  else
    v_ac_evidence := 'No attention-check questions on this survey.';
  end if;

  -- ---- 3. straight_lining — scale/number questions only, excluding a
  -- scale's '__na__' opt-out answers (0041): an opt-out is already charged
  -- by question_coverage below, and counting it here too would either
  -- double-penalise the respondent or, worse, count as a *distinct* value
  -- and inflate variety — silently rewarding an opt-out pattern instead of
  -- flagging it. ----
  select count(*) into v_sl_total
  from survey_questions where template_id = v_template_id and type in ('scale', 'number')
    and not (config ? 'group_id');   -- 0140: multi-rating rows don't count

  select count(*) into v_sl_answered
  from survey_answers a
  join survey_questions q on q.id = a.question_id
  where a.response_id = p_response_id and q.template_id = v_template_id
    and q.type in ('scale', 'number')
    and not (q.config ? 'group_id')   -- 0140
    and (a.value #>> '{}') is distinct from '__na__';

  v_sl_applicable := v_sl_total >= 3 and v_sl_answered >= 3;

  if v_sl_applicable then
    select count(distinct a.value) into v_sl_distinct
    from survey_answers a
    join survey_questions q on q.id = a.question_id
    where a.response_id = p_response_id and q.template_id = v_template_id
      and q.type in ('scale', 'number')
      and not (q.config ? 'group_id')   -- 0140
      and (a.value #>> '{}') is distinct from '__na__';
    v_sl_severity := greatest(0, 1 - (v_sl_distinct - 1)::numeric / greatest(v_sl_answered - 1, 1));
    v_sl_evidence := format('%s distinct value(s) across %s non-opt-out scale/number answer(s)', v_sl_distinct, v_sl_answered);
  else
    v_sl_evidence := 'Fewer than 3 scale/number questions on this survey (multi-rating rows are not counted), or fewer than 3 non-opt-out answers on this response.';
  end if;

  -- ---- 4. contradictions ----
  select count(*) into v_co_total
  from survey_contradiction_rules where template_id = v_template_id;
  v_co_applicable := v_co_total > 0;

  if v_co_applicable then
    select count(*) into v_co_triggered
    from survey_contradiction_rules r
    join survey_answers aa on aa.question_id = r.question_a_id and aa.response_id = p_response_id
    join survey_answers ab on ab.question_id = r.question_b_id and ab.response_id = p_response_id
    where r.template_id = v_template_id
      and (aa.value #>> '{}') = r.value_a
      and (ab.value #>> '{}') = r.value_b;
    v_co_severity := v_co_triggered::numeric / v_co_total;
    v_co_evidence := format('%s of %s contradiction rule(s) triggered', v_co_triggered, v_co_total);
  else
    v_co_evidence := 'No contradiction rules defined for this survey.';
  end if;

  -- ---- 5. open_text_quality ----
  select count(*) into v_ot_answered
  from survey_answers a
  join survey_questions q on q.id = a.question_id
  where a.response_id = p_response_id and q.template_id = v_template_id
    and q.type in ('short_text', 'long_text')
    and coalesce(trim(a.value #>> '{}'), '') <> '';
  v_ot_applicable := v_ot_answered > 0;

  if v_ot_applicable then
    select count(*) into v_ot_poor
    from survey_answers a
    join survey_questions q on q.id = a.question_id
    where a.response_id = p_response_id and q.template_id = v_template_id
      and q.type in ('short_text', 'long_text')
      and coalesce(trim(a.value #>> '{}'), '') <> ''
      and (
        length(trim(a.value #>> '{}')) < 10
        or lower(trim(a.value #>> '{}')) in (
          'asdf', 'n/a', 'na', 'none', 'good', 'great', 'yes', 'no', 'idk', 'ok', 'fine', 'nice'
        )
      );
    v_ot_severity := v_ot_poor::numeric / v_ot_answered;
    v_ot_evidence := format('%s of %s open-text answer(s) look low-effort', v_ot_poor, v_ot_answered);
  else
    v_ot_evidence := 'No open-text questions answered on this response.';
  end if;

  -- ---- 6. question_coverage — opt-out option proxy. Widened (0041) to also
  -- count a scale question with a non-empty config.na_label as "capable",
  -- and a '__na__' answer to it as the opt-out — a UNION with the existing
  -- label-regex path for the three choice types below, not a replacement. ----
  select count(*) into v_qc_capable
  from survey_questions q
  where q.template_id = v_template_id
    and (
      (q.type in ('single_choice', 'multiple_choice', 'dropdown')
       and exists (
         select 1 from jsonb_array_elements(coalesce(q.options, '[]'::jsonb)) o
         where lower(o->>'label') ~ '(prefer not|n/a|not applicable|none of the above|don''t know|dont know|unsure|skip)'
       ))
      or (q.type = 'scale' and coalesce(q.config->>'na_label', '') <> '')
    );
  v_qc_applicable := v_qc_capable > 0;

  if v_qc_applicable then
    select count(*) into v_qc_answered
    from survey_answers a
    join survey_questions q on q.id = a.question_id
    where a.response_id = p_response_id and q.template_id = v_template_id
      and (
        (q.type in ('single_choice', 'multiple_choice', 'dropdown')
         and exists (
           select 1 from jsonb_array_elements(coalesce(q.options, '[]'::jsonb)) o
           where lower(o->>'label') ~ '(prefer not|n/a|not applicable|none of the above|don''t know|dont know|unsure|skip)'
         ))
        or (q.type = 'scale' and coalesce(q.config->>'na_label', '') <> '')
      );

    select count(*) into v_qc_optout
    from survey_answers a
    join survey_questions q on q.id = a.question_id
    where a.response_id = p_response_id and q.template_id = v_template_id
      and (
        (q.type in ('single_choice', 'multiple_choice', 'dropdown')
         and exists (
           select 1 from jsonb_array_elements(coalesce(q.options, '[]'::jsonb)) o
           where lower(o->>'label') ~ '(prefer not|n/a|not applicable|none of the above|don''t know|dont know|unsure|skip)'
             and (
               (a.value #>> '{}') = (o->>'value')
               or (jsonb_typeof(a.value) = 'array' and a.value @> jsonb_build_array(o->>'value'))
             )
         ))
        or (q.type = 'scale' and coalesce(q.config->>'na_label', '') <> '' and (a.value #>> '{}') = '__na__')
      );

    if v_qc_answered > 0 then
      v_qc_severity := v_qc_optout::numeric / v_qc_answered;
    end if;
    v_qc_evidence := format('%s of %s answer(s) chose an opt-out option', v_qc_optout, v_qc_answered);
  else
    v_qc_evidence := 'No opt-out-style options on this survey.';
  end if;

  -- ---- 7. duplicate_detection — hidden fields, falling back to the
  -- response's own respondent_email/respondent_phone for public/anonymous
  -- responses (which have no hidden_field answers to read at all). ----
  select a.value #>> '{}' into v_dd_email
  from survey_answers a join survey_questions q on q.id = a.question_id
  where a.response_id = p_response_id and q.template_id = v_template_id
    and q.type = 'hidden_field' and q.config->>'profile_field' = 'profiles.email'
  limit 1;
  v_dd_email := coalesce(v_dd_email, v_response.respondent_email);

  select a.value #>> '{}' into v_dd_phone
  from survey_answers a join survey_questions q on q.id = a.question_id
  where a.response_id = p_response_id and q.template_id = v_template_id
    and q.type = 'hidden_field' and q.config->>'profile_field' = 'audience_members.phone'
  limit 1;
  v_dd_phone := coalesce(v_dd_phone, v_response.respondent_phone);

  v_dd_applicable := (v_dd_email is not null or v_dd_phone is not null);

  if v_dd_applicable then
    select cand.id into v_dd_match_id
    from (
      select r2.id, r2.submitted_at,
             coalesce(r2.respondent_email, (
               select a2.value #>> '{}' from survey_answers a2 join survey_questions q2 on q2.id = a2.question_id
               where a2.response_id = r2.id and q2.type = 'hidden_field' and q2.config->>'profile_field' = 'profiles.email'
               limit 1
             )) as email,
             coalesce(r2.respondent_phone, (
               select a2.value #>> '{}' from survey_answers a2 join survey_questions q2 on q2.id = a2.question_id
               where a2.response_id = r2.id and q2.type = 'hidden_field' and q2.config->>'profile_field' = 'audience_members.phone'
               limit 1
             )) as phone
      from survey_responses r2
      where r2.template_id = v_template_id
        and r2.id <> p_response_id
        and r2.submitted_at < v_response.submitted_at
    ) cand
    where (v_dd_email is not null and cand.email is not null
           and lower(trim(both from cand.email)) = lower(trim(both from v_dd_email)))
       or (v_dd_phone is not null and cand.phone is not null
           and phone_digits(cand.phone) = phone_digits(v_dd_phone))
    order by cand.submitted_at asc
    limit 1;

    v_dd_severity := case when v_dd_match_id is not null then 1 else 0 end;
    v_dd_evidence := case
      when v_dd_match_id is not null then 'Matches an earlier response''s identity on this survey.'
      else 'No matching identity found among earlier responses.'
    end;
  else
    v_dd_evidence := 'No email/phone identity captured on this response.';
  end if;

  -- ---- assemble ----
  v_signals := jsonb_build_object(
    'completion_time', jsonb_build_object(
      'applicable', true, 'weight', v_ct_weight, 'severity', round(v_ct_severity, 2),
      'contribution', round(v_ct_weight * v_ct_severity, 1),
      'verdict', case when v_ct_severity = 0 then 'clear' when v_ct_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_ct_evidence
    ),
    'attention_checks', jsonb_build_object(
      'applicable', v_ac_applicable, 'weight', v_ac_weight, 'severity', round(v_ac_severity, 2),
      'contribution', round(v_ac_weight * v_ac_severity, 1),
      'verdict', case when v_ac_severity = 0 then 'clear' when v_ac_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_ac_evidence
    ),
    'straight_lining', jsonb_build_object(
      'applicable', v_sl_applicable, 'weight', v_sl_weight, 'severity', round(v_sl_severity, 2),
      'contribution', round(v_sl_weight * v_sl_severity, 1),
      'verdict', case when v_sl_severity = 0 then 'clear' when v_sl_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_sl_evidence
    ),
    'contradictions', jsonb_build_object(
      'applicable', v_co_applicable, 'weight', v_co_weight, 'severity', round(v_co_severity, 2),
      'contribution', round(v_co_weight * v_co_severity, 1),
      'verdict', case when v_co_severity = 0 then 'clear' when v_co_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_co_evidence
    ),
    'open_text_quality', jsonb_build_object(
      'applicable', v_ot_applicable, 'weight', v_ot_weight, 'severity', round(v_ot_severity, 2),
      'contribution', round(v_ot_weight * v_ot_severity, 1),
      'verdict', case when v_ot_severity = 0 then 'clear' when v_ot_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_ot_evidence
    ),
    'question_coverage', jsonb_build_object(
      'applicable', v_qc_applicable, 'weight', v_qc_weight, 'severity', round(v_qc_severity, 2),
      'contribution', round(v_qc_weight * v_qc_severity, 1),
      'verdict', case when v_qc_severity = 0 then 'clear' when v_qc_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_qc_evidence
    ),
    'duplicate_detection', jsonb_build_object(
      'applicable', v_dd_applicable, 'weight', v_dd_weight, 'severity', round(v_dd_severity, 2),
      'contribution', round(v_dd_weight * v_dd_severity, 1),
      'verdict', case when v_dd_severity = 0 then 'clear' when v_dd_severity < 0.6 then 'warning' else 'failed' end,
      'evidence', v_dd_evidence
    ),
    'behaviour', jsonb_build_object(
      'applicable', false, 'weight', v_bh_weight, 'severity', 0, 'contribution', 0, 'verdict', 'clear',
      'evidence', 'Blocked on Step 3 interaction telemetry — not yet built.'
    ),
    'fraud_signals', jsonb_build_object(
      'applicable', false, 'weight', v_fr_weight, 'severity', 0, 'contribution', 0, 'verdict', 'clear',
      'evidence', 'Blocked on Step 3 (Turnstile/rate-limit) telemetry — not yet built.'
    )
  );

  select
    coalesce(sum((value->>'weight')::numeric) filter (where (value->>'applicable')::boolean), 0),
    coalesce(sum((value->>'contribution')::numeric) filter (where (value->>'applicable')::boolean), 0)
    into v_applicable_total, v_penalty_total
  from jsonb_each(v_signals);

  if v_applicable_total > 0 then
    v_score := round(100 * (v_applicable_total - v_penalty_total) / v_applicable_total);
  else
    v_score := 100;
  end if;
  v_score := greatest(0, least(100, v_score));

  v_status := case
    when v_score < 60 then 'reject'
    when v_score < 80 then 'review'
    else 'pass'
  end;

  update survey_responses
  set quality_score = v_score,
      quality_status = v_status,
      signal_breakdown = v_signals,
      duplicate_of = v_dd_match_id
  where id = p_response_id
    and quality_status = 'pending';

  return jsonb_build_object('outcome', 'scored', 'quality_score', v_score, 'quality_status', v_status);
end;
$$;
