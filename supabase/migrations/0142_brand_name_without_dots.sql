-- Client (14 Dec 2026): the platform's name is written "Live En Synergy", with no
-- middle dots, everywhere. The app text changed in code; the emails and in-app
-- notifications are rows in notification_templates (seeded with "Live·En·Synergy"
-- by earlier migrations, and editable by admins), so they need the same change.
--
-- Only the name is replaced, so an admin's own edits to a template survive.
-- Re-runnable: once no template contains the dotted name, it updates nothing.

update notification_templates
   set subject = replace(subject, 'Live·En·Synergy', 'Live En Synergy'),
       body    = replace(body,    'Live·En·Synergy', 'Live En Synergy')
 where subject like '%Live·En·Synergy%'
    or body    like '%Live·En·Synergy%';
