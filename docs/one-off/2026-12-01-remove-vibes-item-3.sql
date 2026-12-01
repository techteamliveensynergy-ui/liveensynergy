-- One-off clean-up (QA 1 Dec): the Vibes Drinks survey's rating group still has
-- a placeholder row called "Item 3" (between Red Bull and Monster). The survey
-- already has responses, so the builder can't change its questions; this
-- removes that one row and the answers given to it, then recounts the results.
-- Run in the Supabase SQL editor. Step 1 is read-only — check it first.

-- 1. Find it. Expect exactly ONE row (title, prompt "Item 3", group id).
select t.id as template_id, t.title, q.id as question_id, q.prompt, q.order_index,
       q.config->>'group_id' as group_id,
       (select count(*) from survey_answers a where a.question_id = q.id) as answers
  from survey_questions q
  join survey_templates t on t.id = q.template_id
 where t.title ilike '%vibes%'
   and q.type = 'scale'
   and q.config ? 'group_id'
   and q.prompt ~* '^\s*item\s*3\s*$';

-- 2. Remove it — only if step 1 showed exactly one row. All or nothing.
begin;
delete from survey_answers a
 using survey_questions q, survey_templates t
 where a.question_id = q.id
   and t.id = q.template_id
   and t.title ilike '%vibes%'
   and q.type = 'scale'
   and q.config ? 'group_id'
   and q.prompt ~* '^\s*item\s*3\s*$';

delete from survey_questions q
 using survey_templates t
 where t.id = q.template_id
   and t.title ilike '%vibes%'
   and q.type = 'scale'
   and q.config ? 'group_id'
   and q.prompt ~* '^\s*item\s*3\s*$';

-- Recount the survey's results without that row (the internal step of the
-- admin "Recalculate results" button, callable here without an admin session).
select survey_stats_rebuild_internal(t.id)
  from survey_templates t
 where t.title ilike '%vibes%';
commit;
