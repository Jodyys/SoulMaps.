-- Run once in Supabase SQL Editor to persist Couple Mini-Games state across devices.
create table if not exists public.couple_games (
  group_id uuid primary key references public.groups(id) on delete cascade,
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) <= 655360),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.couple_games enable row level security;
grant select, insert, update on public.couple_games to authenticated;

drop policy if exists "members read couple_games" on public.couple_games;
create policy "members read couple_games" on public.couple_games
  for select to authenticated
  using (exists (
    select 1 from public.members m
    where m.group_id = couple_games.group_id and m.user_id = (select auth.uid())
  ));

drop policy if exists "members write couple_games" on public.couple_games;
create policy "members write couple_games" on public.couple_games
  for insert to authenticated
  with check (exists (
    select 1 from public.members m
    where m.group_id = couple_games.group_id and m.user_id = (select auth.uid())
  ));

drop policy if exists "members update couple_games" on public.couple_games;
create policy "members update couple_games" on public.couple_games
  for update to authenticated
  using (exists (
    select 1 from public.members m
    where m.group_id = couple_games.group_id and m.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.members m
    where m.group_id = couple_games.group_id and m.user_id = (select auth.uid())
  ));

do $$
begin
  alter publication supabase_realtime add table public.couple_games;
exception when duplicate_object then null;
end $$;
