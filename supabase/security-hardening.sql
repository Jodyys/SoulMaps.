-- Security hardening migration:
-- 1. Rate-limit join_group to prevent brute-forcing invite codes
-- 2. Enforce photo_url scheme/length and routines JSONB size on public.pets

create table if not exists public.join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index if not exists join_attempts_user_time_idx on public.join_attempts (user_id, attempted_at desc);
alter table public.join_attempts enable row level security;
revoke all on table public.join_attempts from public, anon, authenticated;

create or replace function public.join_group(code text, display_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  gid uuid;
  recent_failures int;
begin
  if auth.uid() is null or length(trim(display_name)) not between 1 and 40 then
    raise exception 'Nama anggota tidak valid';
  end if;

  select count(*) into recent_failures
  from public.join_attempts
  where user_id = auth.uid()
    and attempted_at > now() - interval '15 minutes';

  if recent_failures >= 5 then
    raise exception 'Terlalu banyak percobaan kode undangan. Coba lagi dalam 15 menit.';
  end if;

  select id into gid from public.groups where invite_code = upper(trim(code));
  if gid is null then
    insert into public.join_attempts(user_id) values (auth.uid());
    delete from public.join_attempts where attempted_at < now() - interval '1 day';
    raise exception 'Kode undangan tidak ditemukan';
  end if;

  insert into public.members(group_id, user_id, nickname)
  values (gid, auth.uid(), trim(display_name))
  on conflict do nothing;

  return gid;
end; $$;
revoke all on function public.join_group(text, text) from public;
grant execute on function public.join_group(text, text) to authenticated;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pets_photo_url_https_check') then
    alter table public.pets
      add constraint pets_photo_url_https_check
      check (photo_url is null or (length(photo_url) <= 500 and photo_url ~ '^https://')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pets_routines_size_check') then
    alter table public.pets
      add constraint pets_routines_size_check
      check (pg_column_size(routines) <= 32768) not valid;
  end if;
end $$;

-- 3. Use CSPRNG (pgcrypto) for invite codes
alter table public.groups
  alter column invite_code set default 'SM-' || upper(encode(extensions.gen_random_bytes(4), 'hex'));

create or replace function public.rotate_invite_code(gid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare new_code text;
begin
  update public.groups
  set invite_code = 'SM-' || upper(encode(extensions.gen_random_bytes(4), 'hex'))
  where id = gid and created_by = (select auth.uid())
  returning invite_code into new_code;
  if new_code is null then raise exception 'Hanya pemilik grup yang dapat mengganti kode'; end if;
  return new_code;
end; $$;
revoke all on function public.rotate_invite_code(uuid) from public;
grant execute on function public.rotate_invite_code(uuid) to authenticated;
