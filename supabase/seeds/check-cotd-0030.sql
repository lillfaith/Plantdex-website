-- TEST ONLY, read-only in effect: re-draws the last 30 UTC days with the REAL cotd_pick() and reports them, then RAISES so the
-- transaction (including the deleted/recreated snapshots) rolls back and TEST is left exactly as it was. Run via run-migration.yml (directory=seeds).
do $$
declare
  d date; h text; s text; out text := ''; today date := (now() at time zone 'utc')::date;
  seeded int; dup int;
begin
  select count(*) into seeded from public.cotd_card_seasons;
  delete from public.card_of_the_day_picks where day >= today - 29;
  for d in select generate_series(today - 29, today, interval '1 day')::date loop
    h := public.cotd_pick(d);
    select slot into s from public.cotd_card_seasons where card_id = h;
    out := out || d::text || ':' || h || '(' || coalesce(s, '?') || ') ';
  end loop;
  select count(*) - count(distinct herb_id) into dup from public.card_of_the_day_picks where day >= today - 29;
  raise exception 'COTD_SEASON_PROBE seeded=% repeats_in_30_days=% :: %', seeded, dup, out;
end $$;
