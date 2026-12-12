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
