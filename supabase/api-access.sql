-- Run last when "Grant API access to new tables automatically" was left off.
-- RLS policies in the earlier migrations still decide which rows each user can access.
grant usage on schema public to authenticated;

grant select on public.groups, public.members, public.place_events to authenticated;
grant select, insert, update, delete on public.locations to authenticated;
grant select, insert, delete on public.places to authenticated;
grant update (name, radius_m) on public.places to authenticated;
grant select, delete on public.location_history to authenticated;
grant select, insert on public.safety_events to authenticated;
grant update (resolved_at) on public.safety_events to authenticated;
grant select, insert, update on public.profiles to authenticated;

revoke all on public.push_tokens from anon, authenticated;
