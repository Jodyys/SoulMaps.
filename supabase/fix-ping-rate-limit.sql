create or replace function public.enforce_ping_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_count integer;
begin
  if new.message like 'SOS:%' then
    return new;
  end if;

  select count(*) into recent_count
  from public.pings
  where user_id = new.user_id
    and message not like 'SOS:%'
    and created_at > now() - interval '60 seconds';

  if recent_count >= 10 then
    raise exception 'Terlalu banyak kirim kabar. Tunggu 60 detik lagi.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_pings_rate_limit on public.pings;
create trigger trg_pings_rate_limit
before insert on public.pings
for each row execute function public.enforce_ping_rate_limit();
