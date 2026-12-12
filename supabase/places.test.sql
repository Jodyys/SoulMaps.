-- Run after places.sql in the Supabase SQL Editor.
do $$
begin
  if abs(public.distance_meters(0, 0, 0, 0)) > 0.01 then
    raise exception 'Same point must have zero distance';
  end if;
  if public.distance_meters(0, 0, 0.001, 0) not between 110 and 112 then
    raise exception 'Distance for 0.001 degree latitude should be about 111 meters';
  end if;
  if public.distance_meters(0, 0, 0.002, 0) <= 150 then
    raise exception 'Point outside a 150-meter place radius must be outside';
  end if;
end $$;
