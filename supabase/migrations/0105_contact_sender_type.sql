-- 0105 — Contact form: "I'm messaging as" (Dec 2026 site redesign notes).
-- The public contact form now asks who is writing, so the team can route an
-- enquiry without reading it first. Nullable: every earlier row predates the
-- question, and the insert policy ("contact_messages: public insert") already
-- covers the new column.

alter table contact_messages
  add column if not exists sender_type text
    check (sender_type in ('brand', 'artist', 'audience'));
