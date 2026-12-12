create table public.location_history (
  id bigint generated always as identity primary key,
  group_id uuid not null,
  user_id uuid not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  recorded_at timestamptz not null default now(),
  foreign key (group_id, user_id) references public.members(group_id, user_id) on delete cascade
);
create index location_history_group_user_time_idx on public.location_history(group_id, user_id, recorded_at desc);

alter table public.location_history enable row level security;
create policy "members see recent history" on public.location_history for select to authenticated
using (public.is_member(group_id) and recorded_at >= now() - interval '1 month');
create policy "members delete own history" on public.location_history for delete to authenticated
using (user_id = (select auth.uid()));

create or replace function public.record_location_history() returns trigger
language plpgsql security definer set search_path = '' as $$
declare last_point record;
begin
  delete from public.location_history
  where group_id = new.group_id and recorded_at < now() - interval '1 month';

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
revoke all on function public.record_location_history() from public;
create trigger location_history_after_update after insert or update of latitude, longitude on public.locations
for each row execute function public.record_location_history();
