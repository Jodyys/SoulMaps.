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
