-- 0135: Admin user page — suspend an account until a date, and send the user a
-- password reset link (client, 1 Dec 2026). Two notifications the app sends
-- through notify() (so through the outbox and Resend, never Supabase):
--
--   account.suspended            — "suspended until {{until}}"; the suspension
--                                  lifts itself then (profiles.suspended_until,
--                                  lift_expired_suspension(), 0061).
--   account.password_reset_admin — the one-time "choose a new password" link,
--                                  worded as sent by the team (the self-service
--                                  account.password_reset says "someone,
--                                  hopefully you, asked").
--
-- Email only (nothing to read in the bell for either). Additive; re-runnable;
-- an admin's later edits to the templates are kept.

insert into public.notification_events (key, name, description, category, audience, variables, sort_order) values
  ('account.suspended', 'Account suspended',
   'An admin suspended the account until a date (admin user page). Access returns by itself on that date.',
   'account', 'The suspended user', '{user_name,until,reason}', 35),
  ('account.password_reset_admin', 'Password reset link sent by the team',
   'An admin sent the user a link to choose a new password (admin user page). The link lasts one hour and works once.',
   'account', 'The user', '{user_name,reset_link,link}', 75)
on conflict (key) do nothing;

insert into public.notification_settings (event_key, in_app_enabled, email_enabled) values
  ('account.suspended', false, true),
  ('account.password_reset_admin', false, true)
on conflict (event_key) do nothing;

insert into public.notification_templates (event_key, channel, subject, body) values
  ('account.suspended', 'email', 'Your Live·En·Synergy account is suspended',
   'Hi {{user_name}},' || chr(10) || chr(10) ||
   'Your Live·En·Synergy account has been suspended until {{until}} (UK time).' || chr(10) || chr(10) ||
   'Reason: {{reason}}' || chr(10) || chr(10) ||
   'Your access comes back automatically then — just sign in as usual. If you think this is a mistake, contact us at support@liveensynergy.com.' || chr(10) || chr(10) ||
   '— The Live·En·Synergy team'),
  ('account.password_reset_admin', 'email', 'Set a new password for your Live·En·Synergy account',
   'Hi {{user_name}},' || chr(10) || chr(10) ||
   'Our team has sent you a link to set a new password for your Live·En·Synergy account:' || chr(10) || chr(10) ||
   '{{reset_link}}' || chr(10) || chr(10) ||
   'The link works once and lasts one hour. If it has expired, use "Forgot password" on the sign-in page, or ask us for a new one.' || chr(10) || chr(10) ||
   'Didn''t expect this? Your current password keeps working until you change it — contact us at support@liveensynergy.com.' || chr(10) || chr(10) ||
   '— The Live·En·Synergy team')
on conflict (event_key, channel) do nothing;
