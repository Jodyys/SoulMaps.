-- Run after temporary-trips.sql. Safe to run again.
create table if not exists public.place_alert_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  arrived boolean not null default true,
  left_place boolean not null default true,
  primary key (user_id, place_id)
);
alter table public.place_alert_preferences enable row level security;
grant select, insert, update, delete on public.place_alert_preferences to authenticated;
drop policy if exists "own place alert settings" on public.place_alert_preferences;
create policy "own place alert settings" on public.place_alert_preferences
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.places p where p.id = place_id and public.is_member(p.group_id)
));
grant select on public.place_alert_preferences to service_role;

create table if not exists public.arrival_reminders (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  target_user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  created_at timestamptz not null default now(),
  due_at timestamptz not null,
  fired_at timestamptz,
  cancelled_at timestamptz,
  check (owner_id <> target_user_id),
  check (due_at > created_at)
);
create index if not exists arrival_reminders_due_idx on public.arrival_reminders(due_at)
where fired_at is null and cancelled_at is null;
alter table public.arrival_reminders enable row level security;
grant select, insert on public.arrival_reminders to authenticated;
grant update (cancelled_at) on public.arrival_reminders to authenticated;
drop policy if exists "members read arrival reminders" on public.arrival_reminders;
create policy "members read arrival reminders" on public.arrival_reminders for select to authenticated
using (public.is_member(group_id));
drop policy if exists "create own arrival reminders" on public.arrival_reminders;
create policy "create own arrival reminders" on public.arrival_reminders for insert to authenticated
with check (owner_id = (select auth.uid()) and public.is_member(group_id)
  and exists (select 1 from public.members m where m.group_id = arrival_reminders.group_id and m.user_id = target_user_id)
  and exists (select 1 from public.places p where p.group_id = arrival_reminders.group_id and p.id = place_id)
  and due_at <= now() + interval '1 day');
drop policy if exists "cancel own arrival reminders" on public.arrival_reminders;
create policy "cancel own arrival reminders" on public.arrival_reminders for update to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create or replace function public.fire_arrival_reminders() returns void
language plpgsql security definer set search_path = '' as $$
declare reminder record;
begin
  for reminder in
    select r.*, p.latitude, p.longitude, p.radius_m
    from public.arrival_reminders r join public.places p on p.id = r.place_id and p.group_id = r.group_id
    where r.fired_at is null and r.cancelled_at is null and r.due_at <= now()
    for update of r skip locked
  loop
    update public.arrival_reminders set fired_at = now() where id = reminder.id;
    if not exists (
      select 1 from public.place_events e where e.group_id = reminder.group_id
        and e.user_id = reminder.target_user_id and e.place_id = reminder.place_id
        and e.kind = 'arrived' and e.occurred_at >= reminder.created_at
    ) and not exists (
      select 1 from public.locations l where l.group_id = reminder.group_id
        and l.user_id = reminder.target_user_id and l.updated_at >= now() - interval '10 minutes'
        and public.distance_meters(l.latitude, l.longitude, reminder.latitude, reminder.longitude) <= reminder.radius_m
    ) then
      insert into public.pings(group_id, user_id, message)
      values(reminder.group_id, reminder.target_user_id, 'NO_SHOW:' || reminder.place_id);
    end if;
  end loop;
end; $$;
revoke all on function public.fire_arrival_reminders() from public;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('soulmaps-arrival-reminders', '* * * * *',
  'select public.fire_arrival_reminders()');
