-- TEST ONLY. REAL-TEST-BACKEND probe for 0024 (Field Board moderation). Run via run-migration.yml (directory=seeds,
-- project_ref=TEST). Builds throwaway users, calls the REAL functions and tables as the real roles, then ends by RAISING
-- an exception that carries the results, so the whole transaction rolls back and TEST is left exactly as it was.
do $$
declare
  r jsonb := '[]'::jsonb;
  a uuid := gen_random_uuid();  -- reporter
  b uuid := gen_random_uuid();  -- listed target
  c uuid := gen_random_uuid();  -- listed target
  d uuid := gen_random_uuid();  -- NOT listed
  e uuid := gen_random_uuid();  -- cap reporter
  t uuid;
  hb text; hc text; ha text;
  v text;
  st text;
  n integer;
  rows_a integer; rows_b integer;
  seen_handle text;
  i integer;
begin
  insert into auth.users (id, email, aud, role)
    select x, 'mod-' || x || '@example.invalid', 'authenticated', 'authenticated' from unnest(array[a, b, c, d, e]) as x;
  insert into public.leaderboard_participants (user_id, region_id) values (a, null), (b, null), (c, null), (e, null);
  hb := public.board_handle(b); hc := public.board_handle(c); ha := public.board_handle(a);
  r := r || jsonb_build_object('test', 'handle_is_24_hex_and_not_the_uuid', 'pass', hb ~ '^[0-9a-f]{24}$' and position(replace(b::text, '-', '') in hb) = 0);

  -- 1. The name rules.
  r := r || jsonb_build_object('test', 'accepts_ordinary_names', 'pass',
        public.is_safe_display_name('Fern') and public.is_safe_display_name('Spice Bush') and public.is_safe_display_name('Grass Hopper')
        and public.is_safe_display_name(null));
  r := r || jsonb_build_object('test', 'refuses_profanity_url_phone_and_posing', 'pass',
        not public.is_safe_display_name('fuck') and not public.is_safe_display_name('F.U.C.K') and not public.is_safe_display_name('fern.com')
        and not public.is_safe_display_name('555 123 4567') and not public.is_safe_display_name('Plantdex Admin')
        and not public.is_safe_display_name('a@b.co') and not public.is_safe_display_name(repeat('x', 25)));
  begin
    insert into public.profiles (user_id, display_name) values (d, 'fuck');
    r := r || jsonb_build_object('test', 'profile_row_with_blocked_name_refused', 'pass', false);
  exception when check_violation then
    r := r || jsonb_build_object('test', 'profile_row_with_blocked_name_refused', 'pass', true);
  end;
  insert into public.profiles (user_id, display_name) values (b, 'Fern Walker'), (c, 'Moss');
  r := r || jsonb_build_object('test', 'profile_row_with_ordinary_name_accepted', 'pass', true);

  -- 2. Reports as the real roles.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;

  insert into public.board_name_reports (user_id, reported_user_id, reason) values (a, b, 'offensive');
  r := r || jsonb_build_object('test', 'own_direct_insert_allowed', 'pass', true);

  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason) values (a, b, 'sexual');
    st := 'none';
  exception when unique_violation then st := '23505'; end;
  r := r || jsonb_build_object('test', 'second_report_same_target_same_day_refused', 'pass', st = '23505');

  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason) values (b, c, 'offensive');
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'cannot_insert_as_someone_else', 'pass', st = '42501');

  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason) values (a, a, 'offensive');
    st := 'none';
  exception when others then st := sqlstate; end;
  -- Refused by the RLS policy (42501) before the table CHECK (23514) is reached; either is a refusal.
  r := r || jsonb_build_object('test', 'cannot_report_yourself', 'pass', st in ('42501', '23514'), 'state', st);

  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason) values (a, d, 'offensive');
    st := 'none';
  exception when check_violation then st := '23514'; end;
  r := r || jsonb_build_object('test', 'cannot_report_someone_not_listed', 'pass', st = '23514');

  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason) values (a, c, 'not-a-reason');
    st := 'none';
  exception when check_violation then st := '23514'; end;
  r := r || jsonb_build_object('test', 'reason_must_be_in_the_enum', 'pass', st = '23514');

  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason, report_day) values (a, c, 'offensive', date '2020-01-01');
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'client_cannot_choose_the_day_or_timestamps', 'pass', st = '42501');

  begin
    perform 1 from public.board_name_reports limit 1;
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'select_is_refused_to_clients', 'pass', st = '42501');

  begin
    update public.board_name_reports set reason = 'other';
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'update_is_refused', 'pass', st = '42501');

  begin
    delete from public.board_name_reports;
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'delete_is_refused', 'pass', st = '42501');

  -- 3. Standings carry an opaque handle, and the RPC reports by it.
  select s.handle into seen_handle from public.leaderboard_standings(null, 50) s where s.handle = hb;
  r := r || jsonb_build_object('test', 'standings_return_the_handle_for_listed_players', 'pass', seen_handle = hb);
  r := r || jsonb_build_object('test', 'standings_still_publish_no_user_id', 'pass',
        not exists (select 1 from information_schema.parameters p where p.specific_schema = 'public' and p.parameter_mode = 'OUT'
                    and p.specific_name like 'leaderboard_standings%' and p.parameter_name in ('user_id', 'email', 'herb_id')));

  v := public.report_board_name(hc, 'hateful');
  r := r || jsonb_build_object('test', 'rpc_reports_by_handle', 'pass', v = 'reported', 'got', v);
  v := public.report_board_name(hc, 'hateful');
  r := r || jsonb_build_object('test', 'rpc_second_report_same_day_is_already_reported', 'pass', v = 'already_reported', 'got', v);
  v := public.report_board_name(hb, 'other');
  r := r || jsonb_build_object('test', 'rpc_target_reported_directly_is_already_reported', 'pass', v = 'already_reported', 'got', v);
  v := public.report_board_name(ha, 'other');
  r := r || jsonb_build_object('test', 'rpc_refuses_self', 'pass', v = 'self', 'got', v);
  v := public.report_board_name(repeat('0', 24), 'other');
  r := r || jsonb_build_object('test', 'rpc_unknown_handle_is_not_found', 'pass', v = 'not_found', 'got', v);
  v := public.report_board_name(hb, 'bogus');
  r := r || jsonb_build_object('test', 'rpc_bad_reason_is_refused', 'pass', v = 'invalid_reason', 'got', v);

  select count(*) into rows_a from public.export_my_board_reports();
  r := r || jsonb_build_object('test', 'export_returns_only_my_two_reports_with_handles', 'pass', rows_a = 2
        and not exists (select 1 from public.export_my_board_reports() x where x.reported_handle not in (hb, hc)));

  -- 4. Another player sees none of it.
  reset role;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  select count(*) into rows_b from public.export_my_board_reports();
  r := r || jsonb_build_object('test', 'reported_player_cannot_see_reports_about_them', 'pass', rows_b = 0);

  -- 5. Anonymous cannot call the RPCs or write.
  reset role;
  set local role anon;
  begin
    perform public.report_board_name(hb, 'other');
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'anon_cannot_call_report_rpc', 'pass', st = '42501');
  begin
    insert into public.board_name_reports (user_id, reported_user_id, reason) values (a, b, 'other');
    st := 'none';
  exception when insufficient_privilege then st := '42501'; end;
  r := r || jsonb_build_object('test', 'anon_cannot_insert', 'pass', st = '42501');
  reset role;

  -- 6. The daily cap (20) and the per-day uniqueness hold for the writer too.
  for i in 1..21 loop
    t := gen_random_uuid();
    insert into auth.users (id, email, aud, role) values (t, 'mod-t' || i || '-' || t || '@example.invalid', 'authenticated', 'authenticated');
    insert into public.leaderboard_participants (user_id, region_id) values (t, null);
    begin
      insert into public.board_name_reports (user_id, reported_user_id, reason) values (e, t, 'other');
    exception when check_violation then
      n := i;
      exit;
    end;
  end loop;
  r := r || jsonb_build_object('test', 'twenty_first_report_in_a_day_is_refused', 'pass', n = 21, 'stopped_at', n);

  -- 7. Deletion: removing the reporter's account removes the reports they filed; removing a target removes reports about them.
  delete from auth.users where id = a;
  r := r || jsonb_build_object('test', 'deleting_the_reporter_deletes_their_reports', 'pass',
        not exists (select 1 from public.board_name_reports where user_id = a));
  delete from auth.users where id = c;
  r := r || jsonb_build_object('test', 'deleting_a_target_deletes_reports_about_them', 'pass',
        not exists (select 1 from public.board_name_reports where reported_user_id = c));

  -- Compact on purpose: the workflow prints only the head of a failure response.
  raise exception 'PROBE % of % passed. FAILED: %',
    (select count(*) from jsonb_array_elements(jsonb_path_query_array(r, '$[*]')) x where (x ->> 'pass') = 'true'),
    (select count(*) from jsonb_array_elements(r) x where x ? 'pass'),
    coalesce((select jsonb_agg(x ->> 'test') from jsonb_array_elements(r) x where (x ->> 'pass') is distinct from 'true' and x ? 'pass'), '[]'::jsonb);
end $$;
