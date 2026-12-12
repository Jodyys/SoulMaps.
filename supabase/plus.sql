-- Jalankan setelah schema.sql, places.sql, dan history.sql.
-- Riwayat tetap milik anggota grup dan dibatasi 30 hari.
drop policy if exists "members see recent history" on public.location_history;
create policy "members see recent history" on public.location_history for select to authenticated
using (public.is_member(group_id) and recorded_at >= now() - interval '30 days');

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

  if last_point is null or last_point.recorded_at < now() - interval '1 minute' or
    public.distance_meters(last_point.latitude, last_point.longitude, new.latitude, new.longitude) >= 50 then
    insert into public.location_history(group_id, user_id, latitude, longitude, recorded_at)
    values(new.group_id, new.user_id, new.latitude, new.longitude, now());
  end if;
  return new;
end; $$;

create table if not exists public.safety_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  user_id uuid not null,
  kind text not null check (kind in ('sos', 'checkin')),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  foreign key (group_id, user_id) references public.members(group_id, user_id) on delete cascade
);
create index if not exists safety_events_group_time_idx on public.safety_events(group_id, created_at desc);
alter table public.safety_events enable row level security;
grant select, insert on public.safety_events to authenticated;
drop policy if exists "members see safety events" on public.safety_events;
create policy "members see safety events" on public.safety_events for select to authenticated
using (public.is_member(group_id));
drop policy if exists "members create own safety events" on public.safety_events;
create policy "members create own safety events" on public.safety_events for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_member(group_id));
drop policy if exists "creators resolve safety events" on public.safety_events;
create policy "creators resolve safety events" on public.safety_events for update to authenticated
using (user_id = (select auth.uid()) and public.is_member(group_id))
with check (user_id = (select auth.uid()) and public.is_member(group_id));
revoke update on public.safety_events from authenticated;
grant update (resolved_at) on public.safety_events to authenticated;
