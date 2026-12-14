-- ADDITIVE, NOT APPLIED BY THIS BRANCH. The shared weather cache for a COARSE POINT (0.1 degree, about 11 km), beside the
-- per-state cache of 0025. One row per grid cell, rewritten at most hourly by the `weather-observations` edge function.
--
-- A cell is a place, not a person: it holds no user id, no account, no device and no photograph, and a cell is shared by everybody
-- whose rounded position falls in it. RLS is on with no policy, so only the function (service role) can read or write it.
-- Without this table the function still works: a cache miss just means one upstream refresh for that request.

create table if not exists public.weather_obs_point_cache (
  cell text primary key check (cell ~ '^-?[0-9]{1,2}\.[0-9],-?[0-9]{1,3}\.[0-9]$'),
  state_code text not null check (state_code ~ '^[A-Z]{2}$'),
  station_id text not null check (station_id ~ '^[A-Z0-9]{3,5}$'),
  station_name text not null check (char_length(station_name) between 1 and 120),
  station_km integer not null check (station_km between 0 and 200),
  fetched_at timestamptz not null,
  readings jsonb not null check (jsonb_typeof(readings) = 'array')
);

alter table public.weather_obs_point_cache enable row level security;
revoke all on public.weather_obs_point_cache from anon, authenticated;
