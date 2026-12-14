-- Run once in the Supabase SQL Editor after places.sql.
-- Only the member who created a place may edit its name or alert radius.
grant update (name, radius_m) on public.places to authenticated;
drop policy if exists "creators edit places" on public.places;
create policy "creators edit places" on public.places for update to authenticated
using (created_by = (select auth.uid()) and public.is_member(group_id))
with check (created_by = (select auth.uid()) and public.is_member(group_id));
