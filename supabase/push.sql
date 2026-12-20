create table public.push_tokens (
  token text primary key check (length(token) between 20 and 256),
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index push_tokens_user_id_idx on public.push_tokens(user_id);
alter table public.push_tokens enable row level security;

create or replace function public.register_push_token(push_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or length(push_token) < 20 or length(push_token) > 512 or (push_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' and push_token !~ '^[A-Za-z0-9:_-]+$') then
    raise exception 'Token notifikasi tidak valid';
  end if;
  insert into public.push_tokens(token, user_id) values(push_token, auth.uid())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end; $$;

create or replace function public.unregister_push_token(push_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = push_token and user_id = (select auth.uid());
$$;
revoke all on function public.register_push_token(text), public.unregister_push_token(text) from public;
grant execute on function public.register_push_token(text), public.unregister_push_token(text) to authenticated;
