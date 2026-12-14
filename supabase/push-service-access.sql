-- Run once in the SoulMaps SQL Editor after push.sql and couple-features.sql.
-- The push Edge Function uses the project service role key. RLS bypass does not
-- replace table privileges, so grant only the reads it needs.
grant select on table
  public.pings,
  public.place_events,
  public.members,
  public.places,
  public.profiles,
  public.push_tokens
to service_role;

-- Remove Expo tokens that the push service reports as unregistered.
grant delete on table public.push_tokens to service_role;
