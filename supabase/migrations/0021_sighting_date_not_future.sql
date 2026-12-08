-- WRITTEN, NOT APPLIED. Defence in depth for src/lib/sighting-dates.ts.
-- The authority is already `herbdex-action`, which counts only sightings whose date may count; this
-- constraint additionally stops a future-dated row being stored at all. One day of slack past UTC
-- today, so a player at UTC+14 logging their own "today" is never refused.
-- NOT VALID: existing rows are not re-checked (nothing is revoked or rewritten); new inserts are.
alter table public.sightings drop constraint if exists sightings_date_not_future;
alter table public.sightings
  add constraint sightings_date_not_future
  check (date <= (now() at time zone 'utc')::date + 1) not valid;
