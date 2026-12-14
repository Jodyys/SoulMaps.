  -- Run in Supabase SQL Editor. Safe to re-run.
  -- Adds battery_pct to locations and a pings table for 1-tap check-ins.

  alter table public.locations
    add column if not exists battery_pct smallint,
    add column if not exists battery_charging boolean,
    add column if not exists speed_kmh smallint;

  create table if not exists public.pings (
    id bigint generated always as identity primary key,
    group_id uuid not null references public.groups(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    message text not null check (length(trim(message)) between 1 and 120),
    created_at timestamptz not null default now()
  );

  create index if not exists pings_group_created_idx on public.pings (group_id, created_at desc);

  alter table public.pings
    add column if not exists latitude double precision,
    add column if not exists longitude double precision;

  alter table public.pings enable row level security;

  grant select, insert on public.pings to authenticated;
  grant usage, select on sequence public.pings_id_seq to authenticated;

  drop policy if exists "members read pings" on public.pings;
  create policy "members read pings" on public.pings for select to authenticated
    using (public.is_member(group_id));

  drop policy if exists "members send pings" on public.pings;
  create policy "members send pings" on public.pings for insert to authenticated
    with check (user_id = (select auth.uid()) and public.is_member(group_id));

  drop policy if exists "members see recent history" on public.location_history;
  create policy "members see recent history" on public.location_history for select to authenticated
    using (public.is_member(group_id) and recorded_at >= now() - interval '1 month');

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

    if last_point is null or (
      last_point.recorded_at < now() - interval '1 minute' and
      public.distance_meters(last_point.latitude, last_point.longitude, new.latitude, new.longitude) >= 75
    ) then
      insert into public.location_history(group_id, user_id, latitude, longitude, recorded_at)
      values(new.group_id, new.user_id, new.latitude, new.longitude, now());
    end if;
    return new;
  end; $$;

  notify pgrst, 'reload schema';
