-- =============================================================================
-- 0147 — Client feedback FB-00039 and FB-00045 (22 Dec 2026).
--
--   (1) FB-45: "New sign-up" and "New campaign request" tell the admins who it
--       is: name, email and account type; brand and request reference. Only the
--       original wording is replaced, so an admin's own edits survive.
--   (2) FB-39: the redemption note participants read under their code said the
--       organiser "will configure discount codes…" (it was copied from the order
--       form). Those notes become an instruction to the participant.
--       Tiers the artist has confirmed are locked (0045) and are left alone: an
--       admin reopens the codes to change the note there.
--
-- Data only and re-runnable.
-- =============================================================================

update public.notification_events
   set variables = array_append(variables, 'user_email')
 where key = 'admin.new_signup' and not ('user_email' = any (variables));

update public.notification_templates
   set subject = 'New sign-up: {{role_label}}',
       body = '{{user_name}} · {{user_email}} · Account type: {{role_label}}'
 where event_key = 'admin.new_signup' and channel = 'in_app'
   and body = 'A new account registered on the platform.';

update public.notification_templates
   set subject = 'New sign-up: {{role_label}} · Live En Synergy',
       body = E'Hi,\n\nA new account registered on the platform.\n\nName: {{user_name}}\nEmail: {{user_email}}\nAccount type: {{role_label}}\n\n— The Live En Synergy team'
 where event_key = 'admin.new_signup' and channel = 'email'
   and body = E'Hi {{user_name}},\n\nA new account registered on the platform.\n\n— The Live En Synergy team';

update public.notification_templates
   set body = '{{brand_name}} submitted campaign request {{reference}}.'
 where event_key = 'admin.campaign_intake_received' and channel = 'in_app'
   and body = 'A brand submitted a new campaign request.';

update public.notification_templates
   set body = E'Hi,\n\n{{brand_name}} submitted campaign request {{reference}}.\n\n— The Live En Synergy team'
 where event_key = 'admin.campaign_intake_received' and channel = 'email'
   and body = E'Hi {{user_name}},\n\nA brand submitted a new campaign request.\n\n— The Live En Synergy team';

update public.sponsored_event_reward_tiers
   set redemption_instructions = 'Use this discount code on the event''s ticketing website.'
 where redemption_instructions ~* 'configure .*codes?'
   and not public.reward_config_frozen(sponsored_event_id);

update public.reward_codes
   set redemption_instructions = 'Use this discount code on the event''s ticketing website.'
 where redemption_instructions ~* 'configure .*codes?';
