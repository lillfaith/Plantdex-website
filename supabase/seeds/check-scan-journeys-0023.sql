-- TEST ONLY. REAL-TEST-BACKEND scan journeys against 0022 + 0023, through the real functions and roles. Rolls back
-- (ends by raising the results). Clock injection: receipts carry explicit issued_at values either side of the UTC
-- midnight, which is what the payout's "day" is read from.
do $$
declare
  r jsonb := '[]'::jsonb;
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  today date := (now() at time zone 'utc')::date;
  yday date := (now() at time zone 'utc')::date - 1;
  pick text; ypick text; other text;
  s1 uuid; s2 uuid; s3 uuid; s4 uuid; s5 uuid; s6 uuid;
  o1 uuid := gen_random_uuid(); o2 uuid := gen_random_uuid(); o3 uuid := gen_random_uuid();
  o4 uuid := gen_random_uuid(); o5 uuid := gen_random_uuid(); o6 uuid := gen_random_uuid();
  v jsonb; v2 jsonb; bal bigint; ok boolean;
  exp timestamptz := now() + interval '1 day';
begin
  insert into auth.users (id, email, aud, role) values
    (a, 'j-a-' || a || '@example.invalid', 'authenticated', 'authenticated'),
    (b, 'j-b-' || b || '@example.invalid', 'authenticated', 'authenticated'),
    (c, 'j-c-' || c || '@example.invalid', 'authenticated', 'authenticated');
  pick := public.cotd_pick(today); ypick := public.cotd_pick(yday);
  select card_id into other from public.eligible_cards where collection_id <> 'field-cards' and card_id <> pick order by card_id limit 1;
  perform public.set_coin_payouts(true);

  -- sessions
  insert into public.capture_sessions (user_id, nonce_digest, expires_at, consumed_at, observation_id) values (a, '\x00', exp, now(), o1::text) returning id into s1;
  insert into public.capture_sessions (user_id, nonce_digest, expires_at, consumed_at, observation_id) values (a, '\x00', exp, now(), o2::text) returning id into s2;
  insert into public.capture_sessions (user_id, nonce_digest, expires_at, consumed_at, observation_id) values (b, '\x00', exp, now(), o3::text) returning id into s3;
  insert into public.capture_sessions (user_id, nonce_digest, expires_at, consumed_at, observation_id) values (b, '\x00', exp, now(), o4::text) returning id into s4;
  insert into public.capture_sessions (user_id, nonce_digest, expires_at, consumed_at, observation_id) values (c, '\x00', exp, now(), o5::text) returning id into s5;
  insert into public.capture_sessions (user_id, nonce_digest, expires_at, consumed_at, observation_id) values (c, '\x00', exp, now(), o6::text) returning id into s6;

  -- A: legit new discovery of the day's card (J1), then a repeat sighting of the now-owned card on the same day (J2)
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at) values
    ('rcpt_' || repeat('1', 32), a, s1, o1::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, exp),
    ('rcpt_' || repeat('2', 32), a, s2, o2::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, exp);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  v := public.claim_discovery('rcpt_' || repeat('1', 32));
  r := r || jsonb_build_object('test', 'J1_legit_new_discovery_pays_once', 'pass', v ->> 'status' = 'claimed' and (v ->> 'coins_awarded')::int = 50, 'claim', v);
  v := public.claim_discovery('rcpt_' || repeat('2', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'J2_repeat_sighting_of_owned_card_no_second_payout_same_day', 'pass', v ->> 'status' = 'already_held' and (v ->> 'coins_awarded')::int = 0 and bal = 50);
  v := public.claim_discovery('rcpt_' || repeat('1', 32));
  r := r || jsonb_build_object('test', 'J3_duplicate_claim_is_a_noop', 'pass', (v ->> 'coins_awarded')::int = 0 and public.coin_balance() = 50);
  reset role;

  -- B: owns the card already (granted before), first capture of the day = repeat sighting pays once
  insert into public.discoveries (user_id, herb_id) values (b, pick);
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at) values
    ('rcpt_' || repeat('3', 32), b, s3, o3::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, exp),
    ('rcpt_' || repeat('4', 32), b, s4, o4::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, exp);
  -- the second capture's scan row carries an identification-only flag
  insert into public.scans (id, user_id, outcome, identification_observation_id, capture_suspicion) values ('scan_j_b2', b, 'matched', o4, 'ask-another');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  v := public.claim_discovery('rcpt_' || repeat('4', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'J4_flagged_ask_another_pays_nothing_even_for_a_repeat', 'pass', (v ->> 'coins_awarded')::int = 0 and bal = 0, 'claim', v);
  v := public.claim_discovery('rcpt_' || repeat('3', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'J5_repeat_sighting_of_owned_card_pays_once', 'pass', v ->> 'status' = 'already_held' and (v ->> 'coins_awarded')::int = 50 and bal = 50);
  reset role;

  -- C: suspicious capture: identification-only flag opens no NEW card and pays nothing
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at) values
    ('rcpt_' || repeat('5', 32), c, s5, o5::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, exp);
  insert into public.scans (id, user_id, outcome, identification_observation_id, capture_suspicion) values ('scan_j_c1', c, 'matched', o5, 'identification-only');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', c, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', c::text, true);
  set local role authenticated;
  v := public.claim_discovery('rcpt_' || repeat('5', 32));
  bal := public.coin_balance();
  reset role;
  r := r || jsonb_build_object('test', 'J6_identification_only_opens_no_card_and_pays_nothing', 'pass',
        (v ->> 'ok')::boolean is false and v ->> 'code' = 'receipt_ineligible' and bal = 0
        and not exists (select 1 from public.discoveries d where d.user_id = c and d.herb_id = pick), 'claim', v);

  -- Daily reset at UTC midnight (clock injected through issued_at). C: a capture issued 23:59:59 UTC yesterday of
  -- YESTERDAY's card pays for yesterday; one issued 00:00:01 UTC today of TODAY's card pays again; a capture issued
  -- yesterday of today's card pays nothing (it was not that day's card).
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, issued_at, expires_at) values
    ('rcpt_' || repeat('6', 32), c, s6, gen_random_uuid()::text, ypick, 'k', 'species', 'exact', 'top', 'high', 0.9, (yday + 1)::timestamp at time zone 'utc' - interval '1 second', exp),
    ('rcpt_' || repeat('7', 32), c, s6, gen_random_uuid()::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, today::timestamp at time zone 'utc' + interval '1 second', exp),
    ('rcpt_' || repeat('8', 32), c, s6, gen_random_uuid()::text, pick, 'k', 'species', 'exact', 'top', 'high', 0.9, (yday + 1)::timestamp at time zone 'utc' - interval '2 seconds', exp);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', c, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', c::text, true);
  set local role authenticated;
  v := public.claim_discovery('rcpt_' || repeat('8', 32));
  r := r || jsonb_build_object('test', 'R1_capture_of_todays_card_issued_before_midnight_pays_nothing', 'pass', (v ->> 'coins_awarded')::int = 0);
  v := public.claim_discovery('rcpt_' || repeat('6', 32));
  r := r || jsonb_build_object('test', 'R2_yesterdays_card_before_midnight_pays_for_yesterday', 'pass', (v ->> 'coins_awarded')::int = 50 or ypick = pick, 'same_card_both_days', ypick = pick);
  v2 := public.claim_discovery('rcpt_' || repeat('7', 32));
  bal := public.coin_balance();
  r := r || jsonb_build_object('test', 'R3_after_midnight_pays_again_for_the_new_day', 'pass', (v2 ->> 'coins_awarded')::int = 50 and bal = 100, 'balance', bal);
  ok := (public.card_of_the_day(yday) ->> 'completed')::boolean and (public.card_of_the_day(today) ->> 'completed')::boolean;
  r := r || jsonb_build_object('test', 'R4_each_day_completes_separately', 'pass', ok);
  reset role;

  raise exception 'JOURNEY_PROBE_RESULT %', r::text;
end $$;
