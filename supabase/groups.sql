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
