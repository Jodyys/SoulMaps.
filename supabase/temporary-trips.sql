-- Run once in the Supabase SQL Editor after couple-features.sql.
-- A trip starts with TRIP_START:<place uuid> and ends when its owner reaches
-- that saved place. The trigger runs for foreground and background GPS updates.
create or replace function public.finish_temporary_trip() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  start_ping record;
  destination record;
begin
  select id, message into start_ping
  from public.pings
  where group_id = new.group_id and user_id = new.user_id
    and message like 'TRIP_START:%'
  order by id desc limit 1;
  if start_ping is null then return new; end if;

  if exists (
    select 1 from public.pings
    where group_id = new.group_id and user_id = new.user_id
      and id > start_ping.id
      and message in ('TRIP_ARRIVED:' || substr(start_ping.message, 12),
                      'TRIP_CANCEL:' || substr(start_ping.message, 12))
  ) then return new; end if;

  select id, latitude, longitude, radius_m into destination
  from public.places
  where id::text = substr(start_ping.message, 12) and group_id = new.group_id;
  if destination is null then return new; end if;

  if public.distance_meters(new.latitude, new.longitude, destination.latitude, destination.longitude)
      <= greatest(destination.radius_m, 100) then
    insert into public.pings(group_id, user_id, message, latitude, longitude)
    values(new.group_id, new.user_id, 'TRIP_ARRIVED:' || destination.id,
           new.latitude, new.longitude);
  end if;
  return new;
end; $$;

drop trigger if exists finish_temporary_trip_on_location on public.locations;
create trigger finish_temporary_trip_on_location
after insert or update of latitude, longitude on public.locations
for each row execute function public.finish_temporary_trip();

-- Low-battery (<= 15%) and started-charging events when battery state changes.
create or replace function public.notify_low_battery() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if coalesce(old.battery_charging, false) = false
       and coalesce(new.battery_charging, false) = true
       and coalesce(new.battery_pct, 0) < 95 then
      insert into public.pings(group_id, user_id, message)
      values(new.group_id, new.user_id, 'BATTERY_CHARGING:' || coalesce(new.battery_pct::text, ''));
      return new;
    end if;
    if old.battery_pct is not null and old.battery_pct <= 15
       and coalesce(old.battery_charging, false) = false then
      return new;
    end if;
  end if;
  if new.battery_pct is not null and new.battery_pct <= 15
     and coalesce(new.battery_charging, false) = false then
    insert into public.pings(group_id, user_id, message)
    values(new.group_id, new.user_id, 'BATTERY_LOW:' || new.battery_pct::text);
  end if;
  return new;
end; $$;

drop trigger if exists notify_low_battery_on_location on public.locations;
create trigger notify_low_battery_on_location
after insert or update on public.locations
for each row execute function public.notify_low_battery();
