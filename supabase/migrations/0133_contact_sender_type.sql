-- 0133: "I'm messaging as" on the public contact form (Figma "Contact Us" notes,
-- Nov 2026): Brand / Artist or Event Organiser / Audience member or Participant.
-- Additive and nullable: older enquiries have no value, and the form's action
-- falls back to folding the choice into the subject if this isn't applied yet.
alter table contact_messages
  add column if not exists sender_type text;

alter table contact_messages
  drop constraint if exists contact_messages_sender_type_check;
alter table contact_messages
  add constraint contact_messages_sender_type_check
  check (sender_type is null or sender_type in ('brand', 'artist', 'audience'));

comment on column contact_messages.sender_type is
  'Who the sender says they are on the contact form: brand | artist (artist or event organiser) | audience. Null on enquiries before 0133.';
