-- Kabarin full setup. Run once in a new Supabase project.
BEGIN;

-- ===== schema.sql =====

create extension if not exists pgcrypto;

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 10)),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table public.members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (length(trim(nickname)) between 1 and 40),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table public.locations (
  group_id uuid not null,
  user_id uuid not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id),
  foreign key (group_id, user_id) references public.members(group_id, user_id) on delete cascade
);

create or replace function public.is_member(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where group_id = gid and user_id = (select auth.uid()));
$$;
revoke all on function public.is_member(uuid) from public;
grant execute on function public.is_member(uuid) to authenticated;

create or replace function public.create_group(group_name text, display_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  if auth.uid() is null or length(trim(group_name)) not between 1 and 80 or length(trim(display_name)) not between 1 and 40 then
    raise exception 'Nama grup atau nama anggota tidak valid';
  end if;
  insert into public.groups(name, created_by) values(trim(group_name), auth.uid()) returning id into gid;
  insert into public.members(group_id, user_id, nickname) values(gid, auth.uid(), trim(display_name));
  return gid;
end; $$;
create or replace function public.join_group(code text, display_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  if auth.uid() is null or length(trim(display_name)) not between 1 and 40 then raise exception 'Nama anggota tidak valid'; end if;
  select id into gid from public.groups where invite_code = upper(trim(code));
  if gid is null then raise exception 'Kode undangan tidak ditemukan'; end if;
  insert into public.members(group_id, user_id, nickname) values(gid, auth.uid(), trim(display_name)) on conflict do nothing;
  return gid;
end; $$;
revoke all on function public.create_group(text,text), public.join_group(text,text) from public;
grant execute on function public.create_group(text,text), public.join_group(text,text) to authenticated;

alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.locations enable row level security;
create policy "members see groups" on public.groups for select to authenticated using (public.is_member(id));
create policy "members see members" on public.members for select to authenticated using (public.is_member(group_id));
create policy "members see locations" on public.locations for select to authenticated using (public.is_member(group_id));
create policy "own location insert" on public.locations for insert to authenticated with check (user_id = (select auth.uid()) and public.is_member(group_id));
create policy "own location update" on public.locations for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.is_member(group_id));
create policy "own location delete" on public.locations for delete to authenticated using (user_id = (select auth.uid()));


-- ===== places.sql =====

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
create policy "creators remove places" on public.places for delete to authenticated
using (created_by = (select auth.uid()) and public.is_member(group_id));
create policy "creators edit places" on public.places for update to authenticated
using (created_by = (select auth.uid()) and public.is_member(group_id))
with check (created_by = (select auth.uid()) and public.is_member(group_id));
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
declare place_row record; was_inside boolean; is_inside boolean;
begin
  for place_row in select * from public.places where group_id = new.group_id loop
    is_inside := public.distance_meters(new.latitude, new.longitude, place_row.latitude, place_row.longitude) <= place_row.radius_m;
    was_inside := case when tg_op = 'INSERT' then false else
      public.distance_meters(old.latitude, old.longitude, place_row.latitude, place_row.longitude) <= place_row.radius_m end;
    if is_inside <> was_inside then
      insert into public.place_events(group_id, user_id, place_id, kind, occurred_at)
      values(new.group_id, new.user_id, place_row.id, case when is_inside then 'arrived' else 'left' end, new.updated_at);
    end if;
  end loop;
  return new;
end; $$;
revoke all on function public.record_place_events() from public;
drop trigger if exists location_place_events on public.locations;
create trigger location_place_events after insert or update of latitude, longitude on public.locations
for each row execute function public.record_place_events();


-- ===== history.sql =====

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
using (public.is_member(group_id) and recorded_at >= now() - interval '24 hours');
create policy "members delete own history" on public.location_history for delete to authenticated
using (user_id = (select auth.uid()));

create or replace function public.record_location_history() returns trigger
language plpgsql security definer set search_path = '' as $$
declare last_point record;
begin
  delete from public.location_history
  where group_id = new.group_id and recorded_at < now() - interval '24 hours';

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


-- ===== push.sql =====

create table public.push_tokens (
  token text primary key check (length(token) between 20 and 256),
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index push_tokens_user_id_idx on public.push_tokens(user_id);
alter table public.push_tokens enable row level security;

create or replace function public.register_push_token(push_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or push_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' or length(push_token) > 256 then
    raise exception 'Token notifikasi tidak valid';
  end if;
  insert into public.push_tokens(token, user_id) values(push_token, auth.uid())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end; $$;

create or replace function public.unregister_push_token(push_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = push_token and user_id = (select auth.uid());
$$;
revoke all on function public.register_push_token(text), public.unregister_push_token(text) from public;
grant execute on function public.register_push_token(text), public.unregister_push_token(text) to authenticated;


-- ===== groups.sql =====

create or replace function public.rotate_invite_code(gid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare new_code text;
begin
  update public.groups
  set invite_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  where id = gid and created_by = (select auth.uid())
  returning invite_code into new_code;
  if new_code is null then raise exception 'Hanya pembuat grup yang dapat mengganti kode'; end if;
  return new_code;
end; $$;

create or replace function public.leave_group(gid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid;
begin
  select created_by into owner_id from public.groups where id = gid;
  if owner_id is null then raise exception 'Grup tidak ditemukan'; end if;
  if owner_id = (select auth.uid()) then raise exception 'Pembuat grup tidak dapat keluar'; end if;
  delete from public.members where group_id = gid and user_id = (select auth.uid());
  if not found then raise exception 'Kamu bukan anggota grup ini'; end if;
end; $$;

revoke all on function public.rotate_invite_code(uuid), public.leave_group(uuid) from public;
grant execute on function public.rotate_invite_code(uuid), public.leave_group(uuid) to authenticated;


-- ===== plus.sql =====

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


-- ===== avatars.sql =====

-- Run after schema.sql. Safe to retry if an earlier run stopped halfway.
-- Photos stay private to people who share a group.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  avatar_path text,
  updated_at timestamptz not null default now(),
  constraint own_avatar_path check (avatar_path is null or avatar_path like user_id::text || '/%')
);
alter table public.profiles enable row level security;
drop policy if exists "group members see profiles" on public.profiles;
create policy "group members see profiles" on public.profiles for select to authenticated using (
  user_id = (select auth.uid()) or exists (
    select 1 from public.members m where m.user_id = profiles.user_id and public.is_member(m.group_id)
  )
);
drop policy if exists "users add own profile" on public.profiles;
create policy "users add own profile" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "users edit own profile" on public.profiles;
create policy "users edit own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "group members see avatars" on storage.objects;
create policy "group members see avatars" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = (select auth.uid())::text or exists (
      select 1 from public.members m
      where m.user_id::text = (storage.foldername(name))[1] and public.is_member(m.group_id)
    )
  )
);
drop policy if exists "users upload own avatars" on storage.objects;
create policy "users upload own avatars" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "users delete own avatars" on storage.objects;
create policy "users delete own avatars" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);


-- ===== api-access.sql =====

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

COMMIT;
