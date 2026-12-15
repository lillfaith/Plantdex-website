-- TEST ONLY. REAL-TEST-BACKEND probe for 0028 (Card of the Day pays 200 XP as well as 50 coins). Run via run-migration.yml
-- (directory=seeds, project_ref=TEST). Builds throwaway users, drives the REAL claim_discovery as the authenticated role, then ends by
-- RAISING an exception that carries the results, so the transaction rolls back and TEST is left exactly as it was.
create or replace function pg_temp.act_as(uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
  execute 'set local role authenticated';
end $f$;

do $$
declare
  r jsonb := '[]'::jsonb;
  today date := (now() at time zone 'utc')::date;
  pick text; ypick text;
  u_off uuid := gen_random_uuid(); u_new uuid := gen_random_uuid(); u_held uuid := gen_random_uuid();
  u_mast uuid := gen_random_uuid(); u_sus uuid := gen_random_uuid(); u_oth uuid := gen_random_uuid(); u_day uuid := gen_random_uuid();
  s uuid;
  v jsonb; v2 jsonb; v3 jsonb;
  n integer; x integer; ok boolean; bal bigint;
  other text;
begin
  insert into auth.users (id, email, aud, role)
    select u, 'cotd-' || u || '@example.invalid', 'authenticated', 'authenticated' from unnest(array[u_off, u_new, u_held, u_mast, u_sus, u_oth, u_day]) u;
  select public.cotd_pick(today) into pick;
  select public.cotd_pick(today - 1) into ypick;
  select card_id into other from public.eligible_cards e where e.collection_id <> 'field-cards' and e.card_id <> pick order by card_id limit 1;

  -- Fixtures for who already holds what.
  insert into public.discoveries (user_id, herb_id, discovered_at) values (u_held, pick, now() - interval '30 days'), (u_mast, pick, now() - interval '60 days');
  insert into public.learned (user_id, herb_id, learned_at) values (u_mast, pick, now() - interval '50 days');
  insert into public.mastered (user_id, herb_id, mastered_at) values (u_mast, pick, now() - interval '40 days');

  -- One session + receipt per scenario (what identify-plant's service role writes).
  for s in select unnest(array[u_off, u_new, u_held, u_mast, u_sus, u_oth, u_day]) loop null; end loop;
  insert into public.capture_sessions (id, user_id, nonce_digest, expires_at, consumed_at, observation_id, suspect_duplicate)
    select gen_random_uuid(), u, '\x00', now() + interval '10 min', now(), 'obs_' || substr(u::text, 1, 8), (u = u_sus)
      from unnest(array[u_off, u_new, u_held, u_mast, u_sus, u_oth]) u;
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at)
    select 'rcpt_' || substr(md5(cs.user_id::text), 1, 32), cs.user_id, cs.id, cs.observation_id, case when cs.user_id = u_oth then other else pick end,
           'k', 'species', 'exact', 'top', 'high', 0.9, now() + interval '1 day'
      from public.capture_sessions cs where cs.user_id in (u_off, u_new, u_held, u_mast, u_sus, u_oth);
  -- a SECOND capture of the same card on the same day for u_new (a different observation)
  insert into public.capture_sessions (id, user_id, nonce_digest, expires_at, consumed_at, observation_id)
    values (gen_random_uuid(), u_new, '\x00', now() + interval '10 min', now(), 'obs_new_second') returning id into s;
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at)
    values ('rcpt_' || repeat('9', 32), u_new, s, 'obs_new_second', pick, 'k', 'species', 'exact', 'top', 'high', 0.9, now() + interval '1 day');

  -- 1. Card of the Day RPC advertises the XP.
  perform pg_temp.act_as(u_new); v := public.card_of_the_day(); reset role;
  r := r || jsonb_build_object('test', 'rpc_reports_xp_reward_200', 'pass', (v ->> 'xp_reward')::int = 200 and (v ->> 'reward')::int = 50, 'rpc', v);

  -- 2. Switch OFF: claims succeed as identifications but pay neither coins nor XP.
  perform public.set_coin_payouts(false);
  perform pg_temp.act_as(u_off); v := public.claim_discovery('rcpt_' || substr(md5(u_off::text), 1, 32)); reset role;
  select count(*) into n from public.coin_ledger where user_id = u_off;
  r := r || jsonb_build_object('test', 'switch_off_pays_no_xp_no_coins', 'pass', (v ->> 'ok')::boolean and (v ->> 'coins_awarded')::int = 0 and (v ->> 'xp_awarded')::int = 0 and n = 0, 'claim', v);

  -- 3. Switch ON.
  perform public.set_coin_payouts(true);
  -- 3a. a missed payout is recoverable: replay of the already-claimed receipt pays once.
  perform pg_temp.act_as(u_off);
  v := public.claim_discovery('rcpt_' || substr(md5(u_off::text), 1, 32));
  v2 := public.claim_discovery('rcpt_' || substr(md5(u_off::text), 1, 32));
  bal := public.coin_balance(); reset role;
  select count(*) into n from public.coin_ledger where user_id = u_off and reason = 'card_of_the_day' and ref = today::text;
  r := r || jsonb_build_object('test', 'replay_pays_once', 'pass', (v ->> 'coins_awarded')::int = 50 and (v ->> 'xp_awarded')::int = 200 and (v2 ->> 'coins_awarded')::int = 0 and (v2 ->> 'xp_awarded')::int = 0 and bal = 50 and n = 1, 'bal', bal, 'n', n);

  -- 3b. NEW discovery of the day's card: both rewards, the card is recorded.
  perform pg_temp.act_as(u_new); v := public.claim_discovery('rcpt_' || substr(md5(u_new::text), 1, 32)); bal := public.coin_balance(); reset role;
  select count(*) into n from public.discoveries where user_id = u_new and herb_id = pick;
  select count(*) into x from public.coin_ledger where user_id = u_new and reason = 'card_of_the_day' and ref = today::text;
  r := r || jsonb_build_object('test', 'new_discovery_pays_coins_and_xp', 'pass', v ->> 'status' = 'claimed' and (v ->> 'coins_awarded')::int = 50 and (v ->> 'xp_awarded')::int = 200 and bal = 50 and n = 1 and x = 1, 'claim', v, 'bal', bal, 'n', n, 'x', x);
  -- 3c. duplicates cannot pay twice: replay, and a second capture of the same card the same day.
  perform pg_temp.act_as(u_new);
  v2 := public.claim_discovery('rcpt_' || substr(md5(u_new::text), 1, 32));
  v3 := public.claim_discovery('rcpt_' || repeat('9', 32));
  bal := public.coin_balance(); reset role;
  select count(*) into x from public.coin_ledger where user_id = u_new;
  select count(*) into n from public.coin_ledger where user_id = u_new;
  r := r || jsonb_build_object('test', 'duplicate_claims_cannot_pay_twice', 'pass',
        (v2 ->> 'coins_awarded')::int = 0 and (v2 ->> 'xp_awarded')::int = 0 and (v3 ->> 'coins_awarded')::int = 0 and (v3 ->> 'xp_awarded')::int = 0 and bal = 50 and x = 1 and n = 1, 'bal', bal, 'x', x, 'n', n, 'replay', v2, 'second_capture', v3);

  -- 3d. a plant held since before the feature still earns the daily reward.
  perform pg_temp.act_as(u_held); v := public.claim_discovery('rcpt_' || substr(md5(u_held::text), 1, 32)); bal := public.coin_balance(); reset role;
  r := r || jsonb_build_object('test', 'previously_discovered_plant_still_eligible', 'pass', v ->> 'status' = 'already_held' and (v ->> 'coins_awarded')::int = 50 and (v ->> 'xp_awarded')::int = 200 and bal = 50, 'claim', v);
  -- 3e. a MASTERED plant too, and its mastery is untouched.
  perform pg_temp.act_as(u_mast); v := public.claim_discovery('rcpt_' || substr(md5(u_mast::text), 1, 32)); bal := public.coin_balance(); reset role;
  select count(*) into n from public.mastered where user_id = u_mast and herb_id = pick and mastered_at < now() - interval '39 days';
  r := r || jsonb_build_object('test', 'mastered_plant_still_eligible_and_mastery_untouched', 'pass', (v ->> 'coins_awarded')::int = 50 and (v ->> 'xp_awarded')::int = 200 and bal = 50 and n = 1, 'claim', v);

  -- 4. nothing is paid for a suspect session, or for a card that is not the day's.
  perform pg_temp.act_as(u_sus); v := public.claim_discovery('rcpt_' || substr(md5(u_sus::text), 1, 32)); reset role;
  select count(*) into n from public.coin_ledger where user_id = u_sus;
  r := r || jsonb_build_object('test', 'suspect_session_pays_nothing', 'pass', (v ->> 'ok')::boolean and (v ->> 'xp_awarded')::int = 0 and (v ->> 'coins_awarded')::int = 0 and n = 0);
  perform pg_temp.act_as(u_oth); v := public.claim_discovery('rcpt_' || substr(md5(u_oth::text), 1, 32)); reset role;
  select count(*) into n from public.coin_ledger where user_id = u_oth;
  r := r || jsonb_build_object('test', 'other_card_pays_nothing', 'pass', (v ->> 'xp_awarded')::int = 0 and n = 0);

  -- 5. DAY BOUNDARY: a capture issued yesterday (UTC) pays for YESTERDAY's card and day, even when claimed after midnight; today's capture pays separately.
  insert into public.capture_sessions (id, user_id, nonce_digest, issued_at, expires_at, consumed_at, observation_id)
    values (gen_random_uuid(), u_day, '\x00', (today - 1)::timestamptz + interval '23 hours 59 minutes 30 seconds', now() + interval '10 min', now(), 'obs_day_y') returning id into s;
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank, eligibility, rank_position, species_confidence, score, issued_at, expires_at)
    values ('rcpt_' || repeat('8', 32), u_day, s, 'obs_day_y', ypick, 'k', 'species', 'exact', 'top', 'high', 0.9, (today - 1)::timestamptz + interval '23 hours 59 minutes 30 seconds', now() + interval '1 day');
  perform pg_temp.act_as(u_day); v := public.claim_discovery('rcpt_' || repeat('8', 32)); reset role;
  select count(*) into n from public.coin_ledger where user_id = u_day and reason = 'card_of_the_day' and ref = (today - 1)::text;
  select count(*) into x from public.coin_ledger where user_id = u_day and reason = 'card_of_the_day' and ref = today::text;
  r := r || jsonb_build_object('test', 'capture_issued_yesterday_pays_for_yesterday_only', 'pass', (v ->> 'xp_awarded')::int = 200 and n = 1 and x = 0, 'claim', v);

  -- 6. client cannot write a Card of the Day completion or move the day's pick.
  perform pg_temp.act_as(u_sus);
  ok := false; begin insert into public.coin_ledger (user_id, amount, reason, ref) values (u_sus, 50, 'card_of_the_day', '2099-01-01'); exception when others then ok := true; end;
  r := r || jsonb_build_object('test', 'client_cannot_write_cotd_completion', 'pass', ok);
  select count(*) into n from public.research_completions where user_id in (u_off, u_new, u_held, u_mast, u_day);
  r := r || jsonb_build_object('test', 'field_research_rows_untouched', 'pass', n = 0);
  reset role;

  raise exception 'COTD_PROBE_RESULT %', (select string_agg((e ->> 'test') || '=' || (e ->> 'pass'), ' ') from jsonb_array_elements(r) e);
end $$;
