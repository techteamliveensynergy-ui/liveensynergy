-- =============================================================================
-- 0132 — Hand-made analysis reports are written in the background (client,
-- 30 Nov: "it took a long time to generate … notify when reports are ready, by
-- email and in app, with links to the report").
--
-- Reports → Analysis → New used to keep the admin waiting while OpenAI wrote the
-- report, and saved nothing if that ran out of time. Now the report is saved at
-- once with its figures (status 'generating'), the write-up runs in the
-- background, and the row becomes 'complete' (or 'figures_only' with the reason).
--
--   (1) analysis_reports.status also allows 'generating'.
--   (2) New notification admin.analysis_report_ready (in-app + email, email button
--       on) to every admin, linking straight to the report.
--
-- Re-runnable, additive.
-- =============================================================================

alter table public.analysis_reports drop constraint if exists analysis_reports_status_check;
alter table public.analysis_reports
  add constraint analysis_reports_status_check
  check (status in ('generating', 'complete', 'figures_only'));

insert into public.notification_events (key, name, description, category, audience, variables, sort_order) values
  ('admin.analysis_report_ready', 'Analysis report ready',
   'A report made from Reports → Analysis has finished in the background (or could only be saved with its figures, and why).',
   'admin', 'The admin team', '{report_title,outcome,detail}', 471)
on conflict (key) do nothing;

insert into public.notification_settings (event_key, email_button)
select key, true from public.notification_events where key = 'admin.analysis_report_ready'
on conflict (event_key) do nothing;

insert into public.notification_templates (event_key, channel, subject, body)
select v.event_key, v.channel, v.subject, v.body
  from (values
    ('admin.analysis_report_ready', 'in_app', 'Report ready: {{report_title}}',
     '{{report_title}} — {{outcome}}. {{detail}}'),
    ('admin.analysis_report_ready', 'email', 'Report ready: {{report_title}} · Live·En·Synergy',
     'Hi,' || chr(10) || chr(10) ||
     '{{report_title}} — {{outcome}}.' || chr(10) || chr(10) ||
     '{{detail}}' || chr(10) || chr(10) ||
     'Open it with the button below. It stays a draft until an admin publishes it to the brand.' || chr(10) || chr(10) ||
     '— Live·En·Synergy')
  ) as v(event_key, channel, subject, body)
 where not exists (select 1 from public.notification_templates t where t.event_key = v.event_key and t.channel = v.channel);
