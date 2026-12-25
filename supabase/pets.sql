create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 40),
  kind text not null default 'Kucing' check (kind in ('Kucing', 'Anjing', 'Lainnya')),
  photo_url text check (photo_url is null or (length(photo_url) <= 500 and photo_url ~ '^https://')),
  routines jsonb not null default '[]'::jsonb check (pg_column_size(routines) <= 32768),
  created_by uuid not null default auth.uid(),
  updated_at timestamptz not null default now()
);

alter table public.pets enable row level security;
grant select, insert, update, delete on public.pets to authenticated;

drop policy if exists "members manage group pets" on public.pets;
create policy "members manage group pets" on public.pets
  for all to authenticated
  using (exists (select 1 from public.members m where m.group_id = pets.group_id and m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.members m where m.group_id = pets.group_id and m.user_id = (select auth.uid())));

do $$
begin
  alter publication supabase_realtime add table public.pets;
exception when duplicate_object then null;
end $$;
