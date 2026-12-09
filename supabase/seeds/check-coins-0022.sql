-- TEST ONLY. REAL-TEST-BACKEND probe for 0022 (coins + Card of the Day). Run via run-migration.yml
-- (directory=seeds, project_ref=TEST). It builds throwaway fixtures, calls the REAL functions as the real roles,
-- then ends by RAISING an exception that carries the results, so the whole transaction rolls back and TEST is
-- left exactly as it was (the workflow prints the head of the response on failure).
do $$
declare
  r jsonb := '[]'::jsonb;
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  today date := (now() at time zone 'utc')::date;
  pick text;
  other text;
  sa uuid; sb uuid; sc uuid; sd uuid;
  v jsonb; v2 jsonb;
  n integer;
  ok boolean;
  bal bigint;
  field_hits integer := 0;
  d integer;
  p1 text; p2 text;

  procedure_dummy integer;
begin
  -- Fixtures (postgres role). Three throwaway users.
  insert into auth.users (id, email, aud, role) values
    (a, 'coins-a-' || a || '@example.invalid', 'authenticated', 'authenticated'),
    (b, 'coins-b-' || b || '@example.invalid', 'authenticated', 'authenticated'),
    (c, 'coins-c-' || c || '@example.invalid', 'authenticated', 'authenticated');

  -- 1. Pick: shared, deterministic, eligible, never a Field Card.
  select public.cotd_pick(today) into pick;
  select public.cotd_pick(today) into p2;
  r := r || jsonb_build_object('test', 'pick_deterministic_and_stable', 'pass', pick is not null and pick = p2, 'pick', pick);
  r := r || jsonb_build_object('test', 'pick_is_eligible_non_field_card', 'pass',
        exists (select 1 from public.eligible_cards e where e.card_id = pick and e.collection_id <> 'field-cards'));
  for d in 1..200 loop
    select public.cotd_pick(today - d) into p1;
    if exists (select 1 from public.eligible_cards e where e.card_id = p1 and e.collection_id = 'field-cards') then field_hits := field_hits + 1; end if;
  end loop;
  r := r || jsonb_build_object('test', 'no_field_card_in_200_days', 'pass', field_hits = 0);
  r := r || jsonb_build_object('test', 'future_day_has_no_pick', 'pass', public.cotd_pick(today + 3) is null);
  select card_id into other from public.eligible_cards e where e.collection_id <> 'field-cards' and e.card_id <> pick order by card_id limit 1;

  -- same answer for two different players through the public RPC
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  v := public.card_of_the_day();
  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  v2 := public.card_of_the_day();
  reset role;
  r := r || jsonb_build_object('test', 'rpc_same_pick_for_two_players', 'pass', v ->> 'herb_id' = v2 ->> 'herb_id' and v ->> 'herb_id' = pick,
        'resets_at', v ->> 'resets_at');

  -- Sessions + receipts (postgres role = what identify-plant's service role does).
  insert into public.capture_sessions (id, user_id, nonce_digest, expires_at, consumed_at, observation_id)
    values (gen_random_uuid(), a, '\x00', now() + interval '10 min', now(), 'obs_a1') returning id into sa;
  insert into public.capture_sessions (id, user_id, nonce_digest, expires_at, consumed_at, observation_id)
    values (gen_random_uuid(), a, '\x00', now() + interval '10 min', now(), 'obs_a2') returning id into sd;
  insert into public.capture_sessions (id, user_id, nonce_digest, expires_at, consumed_at, observation_id, suspect_duplicate)
    values (gen_random_uuid(), b, '\x00', now() + interval '10 min', now(), 'obs_b1', true) returning id into sb;
  insert into public.capture_sessions (id, user_id, nonce_digest, expires_at, consumed_at, observation_id)
    values (gen_random_uuid(), c, '\x00', now() + interval '10 min', now(), 'obs_c1') returning id into sc;
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at) values
    ('rcpt_' || repeat('a', 32), a, sa, 'obs_a1', pick,  'k', 'species', 'exact', 'top', 'high', 0.9, now() + interval '1 day'),
    ('rcpt_' || repeat('b', 32), a, sd, 'obs_a2', pick,  'k', 'species', 'exact', 'top', 'high', 0.9, now() + interval '1 day'),
    ('rcpt_' || repeat('c', 32), b, sb, 'obs_b1', pick,  'k', 'species', 'exact', 'top', 'high', 0.9, now() + interval '1 day'),
    ('rcpt_' || repeat('d', 32), c, sc, 'obs_c1', pick,  'k', 'species', 'exact', 'top', 'high', 0.05, now() + interval '1 day');
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at)
    select 'rcpt_' || repeat('e', 32), a, sa, 'obs_a1', other, 'k', 'species', 'exact', 'listed', 'high', 0.9, now() + interval '1 day';

  -- 2. Switch OFF: nothing is paid. (Set explicitly so the probe does not depend on TEST's current state.)
  perform public.set_coin_payouts(false);
  select enabled into ok from public.coin_payout_switch where singleton;
  r := r || jsonb_build_object('test', 'switch_off_when_set_off', 'pass', ok = false);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  v := public.claim_discovery('rcpt_' || repeat('a', 32));
  bal := public.coin_balance();
  reset role;
  r := r || jsonb_build_object('test', 'switch_off_pays_nothing', 'pass', (v ->> 'ok')::boolean and (v ->> 'coins_awarded')::int = 0 and bal = 0, 'claim', v);

  -- 3. Switch ON (rolled back with everything else).
  perform public.set_coin_payouts(true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  -- replay of the already-claimed receipt pays now (a missed payout is recoverable) and exactly once
  v := public.claim_discovery('rcpt_' || repeat('a', 32));
  v2 := public.claim_discovery('rcpt_' || repeat('a', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'payout_once_and_replay_noop', 'pass',
        (v ->> 'coins_awarded')::int = 50 and (v2 ->> 'coins_awarded')::int = 0 and bal = 50, 'first', v ->> 'coins_awarded', 'replay', v2 ->> 'coins_awarded', 'balance', bal);
  -- a second capture of the same card the same day (a valid repeat sighting of a held card) pays nothing more
  v := public.claim_discovery('rcpt_' || repeat('b', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'second_sighting_same_day_no_second_payout', 'pass', (v ->> 'ok')::boolean and (v ->> 'coins_awarded')::int = 0 and bal = 50, 'status', v ->> 'status');
  -- a different card pays nothing
  v := public.claim_discovery('rcpt_' || repeat('e', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'other_card_no_payout', 'pass', (v ->> 'coins_awarded')::int = 0 and bal = 50);
  v2 := public.card_of_the_day();
  r := r || jsonb_build_object('test', 'rpc_reports_completed', 'pass', (v2 ->> 'completed')::boolean = true);

  -- suspicious session: claim succeeds as an identification record but pays nothing
  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  v := public.claim_discovery('rcpt_' || repeat('c', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'suspect_session_no_payout', 'pass', (v ->> 'coins_awarded')::int = 0 and bal = 0, 'claim', v);

  -- ineligible: below the confidence floor
  perform set_config('request.jwt.claims', jsonb_build_object('sub', c, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', c::text, true);
  v := public.claim_discovery('rcpt_' || repeat('d', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'ineligible_receipt_no_payout', 'pass', (v ->> 'ok')::boolean is false and bal = 0, 'claim', v);

  -- library / no receipt: nothing to claim, nothing paid
  v := public.claim_discovery('rcpt_' || repeat('f', 32));
  r := r || jsonb_build_object('test', 'no_receipt_no_payout', 'pass', v ->> 'code' = 'receipt_unknown');
  -- another player's receipt is indistinguishable from a forged one
  v := public.claim_discovery('rcpt_' || repeat('a', 32));
  r := r || jsonb_build_object('test', 'foreign_receipt_refused', 'pass', v ->> 'code' = 'receipt_unknown');

  -- client cannot write the ledger, move the switch, or read another player's rows
  ok := false; begin insert into public.coin_ledger (user_id, amount, reason, ref) values (c, 50, 'card_of_the_day', 'x'); exception when insufficient_privilege then ok := true; end;
  r := r || jsonb_build_object('test', 'client_insert_refused', 'pass', ok);
  ok := false; begin update public.coin_ledger set amount = 9999; exception when insufficient_privilege then ok := true; end;
  r := r || jsonb_build_object('test', 'client_update_refused', 'pass', ok);
  ok := false; begin delete from public.coin_ledger; exception when insufficient_privilege then ok := true; end;
  r := r || jsonb_build_object('test', 'client_delete_refused', 'pass', ok);
  ok := false; begin perform public.set_coin_payouts(false); exception when insufficient_privilege then ok := true; end;
  r := r || jsonb_build_object('test', 'client_cannot_flip_switch', 'pass', ok);
  ok := false; begin perform public.cotd_pick(today); exception when insufficient_privilege then ok := true; end;
  r := r || jsonb_build_object('test', 'client_cannot_call_cotd_pick', 'pass', ok);
  select count(*) into n from public.coin_ledger;
  r := r || jsonb_build_object('test', 'select_own_only', 'pass', n = 0, 'rows_visible_to_c', n);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  select count(*) into n from public.coin_ledger;
  r := r || jsonb_build_object('test', 'select_own_rows', 'pass', n = 1);
  reset role;

  raise exception 'COINS_PROBE_RESULT %', r::text;
end $$;
