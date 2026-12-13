-- THE SHARED WEATHER CACHE for "While you were away": one row per US state, rewritten at most hourly by the
-- `weather-observations` edge function. It holds sky readings of a PLACE and nothing about a person.
--
-- NO POLICY FOR ANY ROLE, ON PURPOSE. Row Level Security is on and there is no policy, so `anon` and `authenticated` can neither read
-- nor write it; the function uses the service role, which bypasses RLS. A client that wants the readings asks the function.
-- Nothing here may ever gain a user id, an account, a device, a coordinate, or a photograph.

create table if not exists public.weather_obs_cache (
  state_code text primary key check (state_code ~ '^[A-Z]{2}$'),
  station_id text not null check (station_id ~ '^[A-Z0-9]{3,5}$'),
  station_name text not null check (char_length(station_name) between 1 and 120),
  fetched_at timestamptz not null,
  readings jsonb not null check (jsonb_typeof(readings) = 'array')
);

alter table public.weather_obs_cache enable row level security;
revoke all on public.weather_obs_cache from anon, authenticated;
