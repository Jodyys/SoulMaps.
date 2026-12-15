create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  name text not null check (length(trim(name)) between 1 and 60),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  radius_m integer not null default 150 check (radius_m between 50 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists places_group_id_idx on public.places(group_id);

create table if not exists public.place_events (
  id bigint generated always as identity primary key,
  group_id uuid not null,
  user_id uuid not null,
  place_id uuid not null references public.places(id) on delete cascade,
  kind text not null check (kind in ('arrived', 'left')),
  occurred_at timestamptz not null default now(),
  foreign key (group_id, user_id) references public.members(group_id, user_id) on delete cascade
);
create index if not exists place_events_group_time_idx on public.place_events(group_id, occurred_at desc);

alter table public.places enable row level security;
alter table public.place_events enable row level security;
create policy "members see places" on public.places for select to authenticated using (public.is_member(group_id));
create policy "members add places" on public.places for insert to authenticated
with check (created_by = (select auth.uid()) and public.is_member(group_id));
create policy "members remove places" on public.places for delete to authenticated
using (public.is_member(group_id));
create policy "members edit places" on public.places for update to authenticated
using (public.is_member(group_id))
with check (public.is_member(group_id));
create policy "members see place events" on public.place_events for select to authenticated
using (public.is_member(group_id));

create or replace function public.distance_meters(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
returns double precision language sql immutable set search_path = '' as $$
  select 6371000 * 2 * asin(sqrt(least(1, power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2))));
$$;
revoke all on function public.distance_meters(double precision,double precision,double precision,double precision) from public;
grant execute on function public.distance_meters(double precision,double precision,double precision,double precision) to authenticated;

create or replace function public.record_place_events() returns trigger
language plpgsql security definer set search_path = '' as $$
declare place_row record; dist double precision; last_kind text; next_kind text;
begin
  for place_row in select * from public.places where group_id = new.group_id loop
    dist := public.distance_meters(new.latitude, new.longitude, place_row.latitude, place_row.longitude);
    select kind into last_kind
    from public.place_events
    where group_id = new.group_id and user_id = new.user_id and place_id = place_row.id
    order by occurred_at desc limit 1;

    next_kind := null;
    if dist <= place_row.radius_m and coalesce(last_kind, 'left') <> 'arrived' then
      next_kind := 'arrived';
    elsif dist > place_row.radius_m + 75 and last_kind = 'arrived' then
      next_kind := 'left';
    end if;

    if next_kind is not null then
      insert into public.place_events(group_id, user_id, place_id, kind, occurred_at)
      values(new.group_id, new.user_id, place_row.id, next_kind, new.updated_at);
    end if;
  end loop;
  return new;
end; $$;
revoke all on function public.record_place_events() from public;
drop trigger if exists location_place_events on public.locations;
create trigger location_place_events after insert or update of latitude, longitude on public.locations
for each row execute function public.record_place_events();
