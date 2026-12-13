-- Run in Supabase SQL Editor after avatars.sql or setup.sql.
-- Only members who share a group can read a profile's phone number via the existing profiles RLS policy.
alter table public.profiles add column if not exists phone_e164 text;
alter table public.profiles drop constraint if exists valid_contact_phone;
alter table public.profiles add constraint valid_contact_phone
  check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$');
notify pgrst, 'reload schema';
