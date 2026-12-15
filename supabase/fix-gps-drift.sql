-- Run once in Supabase SQL Editor. Keeps existing location history intact.
-- A new history point needs both elapsed time and actual displacement.
create or replace function public.record_location_history() returns trigger
language plpgsql security definer set search_path = '' as $$
declare last_point record;
begin
  delete from public.location_history
  where group_id = new.group_id and recorded_at < now() - interval '30 days';

  select latitude, longitude, recorded_at into last_point
  from public.location_history
  where group_id = new.group_id and user_id = new.user_id
  order by recorded_at desc limit 1;

  if last_point is null or (
    last_point.recorded_at < now() - interval '12 seconds' and
    public.distance_meters(last_point.latitude, last_point.longitude, new.latitude, new.longitude) >= 35
  ) then
    insert into public.location_history(group_id, user_id, latitude, longitude, recorded_at)
    values(new.group_id, new.user_id, new.latitude, new.longitude, now());
  end if;
  return new;
end; $$;
