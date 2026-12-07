-- 0019: a qualifying journal entry pays 0 board points; discoveries still pay 50. Local PG only.
\set ON_ERROR_STOP on
do $$
declare u uuid := '00000000-0000-0000-0000-0000000000f9'; r record;
begin
  insert into auth.users (id, email) values (u, 'f9@example.invalid') on conflict do nothing;
  insert into public.discoveries (user_id, herb_id) values (u, 'plantago-major');
  insert into public.sightings (id, user_id, herb_id, date, notes)
    values ('sighting_t_1', u, 'plantago-major', current_date, 'a long enough note about the plantain by the path');
  insert into public.leaderboard_participants (user_id) values (u);
  perform set_config('request.jwt.claim.sub', u::text, true);
  select * into r from public.leaderboard_standings(null, 50) where is_self;
  if r.journal_entries <> 1 then raise exception 'FAIL entry not counted: %', r.journal_entries; end if;
  if r.journal_points <> 0 or r.points <> 50 then raise exception 'FAIL points % journal %', r.points, r.journal_points; end if;
  raise notice 'ok    journal entry counted, paid 0; total = 50 (discovery only)';
end $$;
