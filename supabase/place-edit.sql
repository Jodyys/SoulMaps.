-- Run once in the Supabase SQL Editor after places.sql.
-- Every current circle member may edit or remove saved places in that circle.
grant update (name, radius_m) on public.places to authenticated;
drop policy if exists "creators edit places" on public.places;
drop policy if exists "members edit places" on public.places;
create policy "members edit places" on public.places for update to authenticated
using (public.is_member(group_id))
with check (public.is_member(group_id));
drop policy if exists "creators remove places" on public.places;
drop policy if exists "members remove places" on public.places;
create policy "members remove places" on public.places for delete to authenticated
using (public.is_member(group_id));
