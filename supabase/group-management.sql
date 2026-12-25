-- Jalankan di SQL Editor setelah setup.sql. Aman dijalankan ulang.
-- Memasang edit/hapus grup dan format kode undangan SM-XXXXXX.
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

create or replace function public.rename_group(gid uuid, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or new_name is null or length(trim(new_name)) not between 1 and 80 then
    raise exception 'Nama grup harus 1–80 karakter';
  end if;
  update public.groups set name = trim(new_name)
  where id = gid and created_by = auth.uid();
  if not found then raise exception 'Hanya pemilik yang dapat mengubah nama grup'; end if;
end; $$;

create or replace function public.delete_group(gid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.groups where id = gid and created_by = auth.uid();
  if not found then raise exception 'Hanya pemilik yang dapat menghapus grup'; end if;
end; $$;

create or replace function public.rename_my_member(gid uuid, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or new_name is null or length(trim(new_name)) not between 1 and 40 then
    raise exception 'Nama profil harus 1–40 karakter';
  end if;
  update public.members set nickname = trim(new_name)
  where group_id = gid and user_id = auth.uid();
  if not found then raise exception 'Kamu bukan anggota grup ini'; end if;
end; $$;

revoke all on function public.rotate_invite_code(uuid), public.rename_group(uuid,text), public.delete_group(uuid), public.rename_my_member(uuid,text) from public;
grant execute on function public.rotate_invite_code(uuid), public.rename_group(uuid,text), public.delete_group(uuid), public.rename_my_member(uuid,text) to authenticated;
notify pgrst, 'reload schema';
