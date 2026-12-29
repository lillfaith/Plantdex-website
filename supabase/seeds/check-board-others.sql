-- TEST ONLY. Does the Field Board show OTHER players? Builds throwaway users, lists some of them, then reads the board as the real `authenticated`
-- role, exactly as the app does, and ends by RAISING an exception that carries the results, so the whole transaction rolls back and TEST is left
-- exactly as it was. Run via run-migration.yml (directory=seeds, project_ref=TEST).
do $$
declare
  r jsonb := '[]'::jsonb;
  a uuid := gen_random_uuid();  -- listed, global
  b uuid := gen_random_uuid();  -- listed, global
  c uuid := gen_random_uuid();  -- listed in us-ga
  d uuid := gen_random_uuid();  -- signed in, NOT listed
  n integer; base integer; self_rows integer; st text;
  herb text := 'taraxacum-officinale';
begin
  select count(*) into base from public.leaderboard_participants;  -- players already listed on this project
  insert into auth.users (id, email, aud, role)
    select x, 'board-' || x || '@example.invalid', 'authenticated', 'authenticated' from unnest(array[a, b, c, d]) as x;
  insert into public.discoveries (user_id, herb_id) values (a, herb), (b, herb), (c, herb), (d, herb);
  insert into public.leaderboard_participants (user_id, region_id) values (a, null), (b, null), (c, 'us-ga');

  -- As A (listed): the global board
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  select count(*), count(*) filter (where is_self) into n, self_rows from public.leaderboard_standings(null, 50);
  r := r || jsonb_build_object('test', 'listed_player_sees_every_listed_player', 'pass', n = base + 3 and self_rows = 1, 'rows', n, 'already_listed', base, 'self_rows', self_rows);
  select count(*) into n from public.leaderboard_standings('us-ga', 50);
  r := r || jsonb_build_object('test', 'region_board_shows_only_that_region', 'pass', n = 1, 'rows', n);

  -- As D (signed in, not listed): sees the others, and is not on it
  reset role;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', d, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', d::text, true);
  set local role authenticated;
  select count(*), count(*) filter (where is_self) into n, self_rows from public.leaderboard_standings(null, 50);
  r := r || jsonb_build_object('test', 'unlisted_player_sees_them_all_but_is_not_one_of_them', 'pass', n = base + 3 and self_rows = 0, 'rows', n, 'already_listed', base, 'self_rows', self_rows);

  -- Anonymous: refused
  reset role;
  set local role anon;
  begin
    perform 1 from public.leaderboard_standings(null, 50);
    st := 'allowed';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'anonymous_reader_is_refused', 'pass', st = '42501');
  reset role;

  raise exception 'PROBE % of % passed. RESULT: %',
    (select count(*) from jsonb_array_elements(r) e where (e->>'pass')::boolean), jsonb_array_length(r), r::text;
end $$;
