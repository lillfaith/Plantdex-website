#!/usr/bin/env bash
# LOCAL ONLY. Proves docs/release/production-migration-plan.md section 5: existing players keep their collections and XP while
# 0014/0016/0017/0018/0019 are applied in the planned order, enforcement OFF then ON. Throwaway Postgres; never a Supabase project.
#   scripts/test_production_plan_local.sh            # worst case: production has only 0001-0009
#   BASELINE=with1113 scripts/test_production_plan_local.sh   # production already has 0011 + 0013
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"; BASELINE="${BASELINE:-minimal}"
PORT="${PGTESTPORT:-5437}"; DATA="/tmp/plantdex-prodplan-$$"; DB=prodplan
PGBIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"; export PATH="$PGBIN:$PATH"
AS=""; if [ "$(id -u)" = 0 ]; then id postgres >/dev/null 2>&1 || useradd -r postgres; AS=postgres; fi
run() { if [ -n "$AS" ]; then su "$AS" -s /bin/bash -c "PATH=$PATH $1"; else bash -c "$1"; fi; }
cleanup() { run "pg_ctl -D $DATA -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$DATA" /tmp/prodplan-$$; }
trap cleanup EXIT
rm -rf "$DATA"; mkdir -p "$DATA" /tmp/prodplan-$$; [ -n "$AS" ] && chown "$AS" "$DATA"; chmod 700 "$DATA"
run "initdb -D $DATA -A trust -U postgres" >/dev/null
run "pg_ctl -D $DATA -o '-p $PORT -k /tmp -c fsync=off' -l $DATA/log start" >/dev/null
for _ in $(seq 1 30); do psql -h /tmp -p "$PORT" -U postgres -tAc 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done
psql -h /tmp -p "$PORT" -U postgres -q -c "create database $DB"
P=(psql -h /tmp -p "$PORT" -U postgres -d "$DB" -q -v ON_ERROR_STOP=1)
q() { "${P[@]}" -At -c "$1"; }
mig() { "${P[@]}" -f "supabase/migrations/$1" >/dev/null 2>&1 || { echo "FAIL: migration $1 did not apply"; exit 1; }; }
T=/tmp/prodplan-$$; fail=0
ok() { echo "ok    $1"; }
bad() { echo "FAIL  $1"; fail=1; }
check() { if [ "$2" = "$3" ]; then ok "$1 ($3)"; else bad "$1: expected '$3' got '$2'"; fi; }

TABLES="discoveries learned mastered research_completions unlocked_achievements sightings profiles leaderboard_participants"
counts() { for t in $TABLES; do printf '%s=%s ' "$t" "$(q "select count(*) from public.$t")"; done; }
state_json() { q "select json_object_agg(u.email, json_build_object(
  'discoveries', coalesce((select json_object_agg(herb_id, discovered_at) from public.discoveries where user_id=u.id),'{}'::json),
  'learned',     coalesce((select json_object_agg(herb_id, learned_at) from public.learned where user_id=u.id),'{}'::json),
  'mastered',    coalesce((select json_object_agg(herb_id, mastered_at) from public.mastered where user_id=u.id),'{}'::json),
  'research',    coalesce((select json_object_agg(task_id, completed_at) from public.research_completions where user_id=u.id),'{}'::json),
  'achievements',coalesce((select json_object_agg(achievement_id, unlocked_at) from public.unlocked_achievements where user_id=u.id),'{}'::json)
 )) from auth.users u"; }
npx --no-install esbuild scripts/prod-plan/xp-snapshot.mts --bundle --platform=node --format=cjs --log-level=error --outfile=$T/xp.cjs
xp() { state_json | node $T/xp.cjs; }
standings() { q "select json_agg(t order by display_name) from public.leaderboard_standings(null, 200) t"; }

echo "== baseline=$BASELINE: stub + 0001..0009 + 0011 (0010 and 0012 deliberately NOT applied: the plan says they are not needed)"
"${P[@]}" -f docs/discoveries/sql/local-supabase-stub.sql >/dev/null
for f in 0001_accounts 0002_scans 0003_profiles 0004_seed_shelf 0005_species_packets 0006_identification 0007_unlock_bases 0008_collection_entitlements 0009_atomic_scan_quota; do mig $f.sql; done
python3 scripts/prod-plan/gen_seed.py > $T/seed.sql
sed '/^-- PARTICIPANTS/,$d' $T/seed.sql > $T/seed_main.sql; sed -n '/^-- PARTICIPANTS/,$p' $T/seed.sql | grep -v '^-- IDS' > $T/seed_part.sql
"${P[@]}" -f $T/seed_main.sql >/dev/null
SHADOW=$(grep -oP 'shadow-insert=\K\S+' $T/seed.sql); CLAIM=$(grep -oP 'claim=\K\S+' $T/seed.sql); REFUSED=$(grep -oP 'refused=\K\S+' $T/seed.sql)
# 0011 only creates the (empty) board table and its function; board opt-ins cannot exist before it, so they are inserted straight after it.
# It is applied BEFORE the S0 snapshot in both baselines. 0013 is a plan step in "minimal" and part of the baseline in "with1113".
mig 0011_leaderboard.sql; "${P[@]}" -f $T/seed_part.sql >/dev/null
if [ "$BASELINE" = with1113 ]; then mig 0013_leaderboard_integrity.sql; fi

echo "== S0: legacy snapshot (copy of every row of every progress table, taken before any plan step)"
"${P[@]}" >/dev/null <<'SQL'
create schema plan_test;
create table plan_test.discoveries as select user_id, herb_id, discovered_at from public.discoveries;
create table plan_test.learned as select user_id, herb_id, learned_at from public.learned;
create table plan_test.mastered as select user_id, herb_id, mastered_at from public.mastered;
create table plan_test.research_completions as select user_id, task_id, completed_at from public.research_completions;
create table plan_test.unlocked_achievements as select user_id, achievement_id, unlocked_at from public.unlocked_achievements;
create table plan_test.sightings as select id, user_id, herb_id, date, notes, photo_path, created_at from public.sightings;
create table plan_test.profiles as select user_id, display_name, avatar_herb_id, pinned_achievement_ids from public.profiles;
create table plan_test.leaderboard_participants as select user_id, region_id, joined_at from public.leaderboard_participants where true;
SQL
C0=$(counts); echo "   $C0"
check "35 legacy discoveries seeded" "$(q 'select count(*) from public.discoveries')" 35
xp > $T/xp0.json; echo "   XP0 $(cat $T/xp0.json)"

# every legacy table must be a subset-equal of its snapshot: nothing deleted, nothing modified (added rows reported separately)
untouched() { # $1 label
  local bad_=0
  for spec in "discoveries:user_id, herb_id, discovered_at" "learned:user_id, herb_id, learned_at" "mastered:user_id, herb_id, mastered_at" \
              "research_completions:user_id, task_id, completed_at" "unlocked_achievements:user_id, achievement_id, unlocked_at" \
              "sightings:id, user_id, herb_id, date, notes, photo_path, created_at" "profiles:user_id, display_name, avatar_herb_id, pinned_achievement_ids" \
              "leaderboard_participants:user_id, region_id, joined_at"; do
    t=${spec%%:*}; cols=${spec#*:}
    n=$(q "select count(*) from (select $cols from plan_test.$t except select $cols from public.$t) x")
    [ "$n" = 0 ] || { bad "$1: $n legacy $t row(s) deleted or modified"; bad_=1; }
  done
  [ $bad_ = 0 ] && ok "$1: every legacy row in all 8 tables is still present and byte-identical"
}
step() { # $1 file, $2 label
  mig "$1"; local c; c=$(counts)
  if [ "$c" = "$C0" ]; then ok "after $2: row counts unchanged"; else bad "after $2: counts changed: $C0 -> $c"; fi
  untouched "after $2"
}

if [ "$BASELINE" != with1113 ]; then step 0013_leaderboard_integrity.sql 0013; fi
step 0014_confirm_scan.sql 0014
step 0016_discovery_capture_enforcement.sql 0016
check "0016 left the switch OFF" "$(q 'select enforce from public.discovery_enforcement')" f
check "0016 grandfathered every one of the 35 legacy rows" "$(q "select count(*) from public.discovery_grandfathered where source='migration_0016'")" 35
step 0017_daily_research_offers.sql 0017
step 0018_receipt_confidence_floor.sql 0018
# idempotence of the whole sequence: apply each again
for f in 0014_confirm_scan 0016_discovery_capture_enforcement 0017_daily_research_offers 0018_receipt_confidence_floor; do mig $f.sql; done
check "re-running 0014/0016/0017/0018 leaves counts unchanged" "$(counts)" "$C0"
check "re-run did not change the grandfather set" "$(q 'select count(*) from public.discovery_grandfathered')" 35

echo "== Board BEFORE 0019 (0013 body: journal entries pay 15)"
standings > $T/board_before.json
check "50_board_journal_impact lists exactly the three players who will lose points" "$(PGOPTIONS='-c default_transaction_read_only=on' "${P[@]}" -At -F '|' -f docs/release/sql/prod/50_board_journal_impact_readonly.sql | cut -d'|' -f2,4,5,6 | tr '\n' ' ')" "Alice Fern|1020|120|900 Bob Moss|610|60|550 Carol Reed|315|15|300 "
step 0019_leaderboard_journal_zero.sql 0019
standings > $T/board_after.json
mig 0019_leaderboard_journal_zero.sql
check "0019 re-run leaves the board identical" "$(standings | md5sum)" "$(md5sum < $T/board_after.json)"

echo "== XP after all five migrations, enforcement OFF"
xp > $T/xp1.json
check "XP per player identical after migrations (shared reducer)" "$(md5sum < $T/xp1.json)" "$(md5sum < $T/xp0.json)"

echo "== SHADOW (enforcement OFF): an unreceipted direct insert still works and is stamped with the server clock"
"${P[@]}" <<SQL
do \$\$ declare n int; r timestamptz; begin
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1', true);
  set local role authenticated;
  insert into public.discoveries (user_id, herb_id, discovered_at) values ('00000000-0000-0000-0000-0000000000a1', '$SHADOW', '2020-01-01');
  reset role;
  select recorded_at into r from public.discoveries where herb_id='$SHADOW';
  if r < now() - interval '1 minute' then raise exception 'recorded_at was not the server clock'; end if;
  raise notice 'ok    OFF: unreceipted insert accepted; recorded_at is the server clock even though discovered_at was back-dated to 2020';
end \$\$;
SQL
check "legacy rows still identical after a shadow insert" "$(q "select count(*) from (select user_id,herb_id,discovered_at from plan_test.discoveries except select user_id,herb_id,discovered_at from public.discoveries) x")" 0
check "discoveries now 36 (35 legacy + 1 shadow)" "$(q 'select count(*) from public.discoveries')" 36

echo "== ENFORCEMENT ON, cutoff = now()"
check "refuses ON without the phrase" "$("${P[@]}" -At -c "set role service_role; select public.set_discovery_enforcement(true, now(), 'yes')" 2>&1 | grep -c confirmation_phrase_required)" 1
check "refuses a future cutoff" "$("${P[@]}" -At -c "set role service_role; select public.set_discovery_enforcement(true, now() + interval '1 hour', 'ENFORCE NEW DISCOVERIES')" 2>&1 | grep -c cutoff_required)" 1
check "authenticated cannot flip the switch" "$("${P[@]}" -At -c "set role authenticated; select public.set_discovery_enforcement(false, null, 'x')" 2>&1 | grep -c 'permission denied')" 1
"${P[@]}" -At -c "set role service_role; select public.set_discovery_enforcement(true, now(), 'ENFORCE NEW DISCOVERIES')" | sed 's/^/   /'
check "switch is ON" "$(q 'select enforce from public.discovery_enforcement')" t
check "grandfather set = 35 legacy + 1 shadow-period row" "$(q 'select count(*) from public.discovery_grandfathered')" 36
check "...of which source=enable_cutoff" "$(q "select count(*) from public.discovery_grandfathered where source='enable_cutoff'")" 1
check "row counts of the 7 other tables unchanged by ON" "$(for t in learned mastered research_completions unlocked_achievements sightings profiles leaderboard_participants; do printf '%s ' "$(q "select count(*) from public.$t")"; done)" "$(echo "$C0" | sed -E 's/discoveries=35 //; s/[a-z_]+=//g')"
untouched "after enforcement ON"
xp > $T/xp2.json
"${P[@]}" -At -c "select 1" >/dev/null
# XP of the legacy state after ON, restricted to legacy rows, must equal XP0; the shadow row adds exactly its card XP
python3 - "$T/xp0.json" "$T/xp2.json" "$SHADOW" <<'PY' || fail=1
import json, sys
a, b = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
herbs = {h['id']: h for h in json.load(open('src/data/herbs.json'))['herbs']}
xp = herbs[sys.argv[3]]['xp']
bad = False
for u in a:
    d = b[u]['xp'] - a[u]['xp']
    want = xp if u.startswith('alice') else 0
    if d != want: print(f"FAIL  XP delta for {u}: {d} (want {want})"); bad = True
if bad: sys.exit(1)
print(f"ok    XP after ON: every player equals their pre-migration XP; only alice moved, by exactly the shadow card's printed XP ({xp})")
PY

echo "== ENFORCEMENT ON: behaviour"
"${P[@]}" <<SQL
do \$\$
declare a uuid := '00000000-0000-0000-0000-0000000000a1'; b uuid := '00000000-0000-0000-0000-0000000000b2';
        e uuid := '00000000-0000-0000-0000-0000000000e5'; dv uuid := '00000000-0000-0000-0000-0000000000d4';
        legacy text; v_ok boolean; msg text; r jsonb; sid uuid; nonce text; rid text; c jsonb;
begin
  -- 1. a NEW unreceipted insert is refused
  perform set_config('request.jwt.claim.sub', a::text, true);
  begin
    set local role authenticated;
    insert into public.discoveries (user_id, herb_id) values (a, '$REFUSED');
    reset role; raise exception 'FAIL  unreceipted insert was accepted under ON';
  exception when sqlstate '42501' then reset role; raise notice 'ok    ON: new unreceipted insert refused (42501 %)', sqlerrm; end;
  -- 2. a grandfathered LEGACY row can be deleted and re-inserted (rolled back afterwards so nothing is actually removed)
  select herb_id into legacy from plan_test.discoveries where user_id = a order by herb_id limit 1;
  begin
    set local role authenticated;
    delete from public.discoveries where user_id = a and herb_id = legacy;
    insert into public.discoveries (user_id, herb_id) values (a, legacy);
    v_ok := true; reset role;
    raise exception 'rollback_probe';
  exception when others then reset role; if sqlerrm <> 'rollback_probe' then raise exception 'FAIL  legacy re-insert refused: %', sqlerrm; end if; end;
  raise notice 'ok    ON: a grandfathered legacy discovery can still be re-inserted (probe rolled back)';
  -- 3. the shadow-period row (grandfathered by the cutoff) can too
  begin
    set local role authenticated;
    delete from public.discoveries where user_id = a and herb_id = '$SHADOW';
    insert into public.discoveries (user_id, herb_id) values (a, '$SHADOW');
    reset role; raise exception 'rollback_probe';
  exception when others then reset role; if sqlerrm <> 'rollback_probe' then raise exception 'FAIL  shadow row re-insert refused: %', sqlerrm; end if; end;
  raise notice 'ok    ON: the shadow-period row (cutoff = now) can be re-inserted too';
  -- 4. the legacy invalid id ('phantom-plant') is never re-insertable: 0013 refuses it, and it never scored
  perform set_config('request.jwt.claim.sub', e::text, true);
  begin
    set local role authenticated;
    delete from public.discoveries where user_id = e;
    insert into public.discoveries (user_id, herb_id) values (e, 'phantom-plant');
    reset role; raise exception 'FAIL  phantom id re-insert accepted';
  exception when check_violation then reset role; raise notice 'ok    ON: an invalid legacy id stays in place but cannot be re-inserted (0013 CHECK, 23514)'; end;
  -- 5. learned/mastered for an UNDISCOVERED card is refused; for a discovered card it is allowed (rolled back)
  perform set_config('request.jwt.claim.sub', dv::text, true);
  begin
    set local role authenticated;
    insert into public.learned (user_id, herb_id) values (dv, '$REFUSED');
    reset role; raise exception 'FAIL  learned without discovery accepted';
  exception when sqlstate '42501' then reset role; raise notice 'ok    ON: learned for an undiscovered card refused (discovery_required_first)'; end;
  begin
    set local role authenticated;
    insert into public.learned (user_id, herb_id) select dv, herb_id from public.discoveries where user_id = dv limit 1;
    reset role; raise exception 'rollback_probe';
  exception when others then reset role; if sqlerrm <> 'rollback_probe' then raise exception 'FAIL  learned for a discovered card refused: %', sqlerrm; end if; end;
  raise notice 'ok    ON: learned for an already-discovered legacy card is still allowed';
  -- 6. the legal path: capture session -> service role issues a receipt -> player claims it
  perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated; r := public.open_capture_session(); reset role;
  sid := (r ->> 'session_id')::uuid; nonce := r ->> 'nonce';
  set local role service_role;
  perform public.consume_capture_session(b, sid, nonce, 'obs_plan_1', array[repeat('c',64)]);
  r := public.issue_capture_receipts(b, sid, jsonb_build_array(jsonb_build_object('herb_id','$CLAIM','observed_taxon_key','x','observed_taxon_rank','species','eligibility','exact','rank_position','top','species_confidence','moderate','score',0.8)));
  reset role;
  rid := r -> 0 ->> 'id';
  perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated; c := public.claim_discovery(rid); reset role;
  if c ->> 'status' is distinct from 'claimed' then raise exception 'FAIL  claim: %', c; end if;
  raise notice 'ok    ON: a receipted capture claims a NEW card for bob (status=%)', c ->> 'status';
  -- 7. a service-role direct insert is refused too (the trigger binds every role)
  begin
    set local role service_role;
    insert into public.discoveries (user_id, herb_id) values (b, '$REFUSED');
    reset role; raise exception 'FAIL  service-role unreceipted insert accepted';
  exception when sqlstate '42501' then reset role; raise notice 'ok    ON: a service-role unreceipted insert is refused as well'; end;
  -- 8. 0017: a legacy daily is not re-checked; a fresh daily without an offer is refused; a standing task is untouched
  begin
    set local role service_role;
    insert into public.research_completions (user_id, task_id) select a, task_id from public.research_completions where user_id = a and task_id like 'daily:%' on conflict do nothing;
    reset role;
  exception when others then reset role; raise exception 'FAIL  legacy daily re-insert (on conflict do nothing) errored: %', sqlerrm; end;
  raise notice 'ok    0017: re-inserting an existing legacy daily does not error (rows are never re-checked)';
  begin
    set local role service_role;
    insert into public.research_completions (user_id, task_id) values (dv, 'daily:find:$REFUSED');
    reset role; raise exception 'FAIL  un-offered daily accepted';
  exception when sqlstate '42501' then reset role; raise notice 'ok    0017: a daily that was never offered is refused (%)', sqlerrm; end;
  begin
    set local role service_role;
    insert into public.research_completions (user_id, task_id) values (dv, 'seasonal:summer');
    reset role; raise exception 'rollback_probe';
  exception when others then reset role; if sqlerrm <> 'rollback_probe' then raise exception 'FAIL  standing task refused: %', sqlerrm; end if; end;
  raise notice 'ok    0017: standing (non-daily) tasks are unaffected';
end \$\$;
SQL
untouched "after the ON behaviour probes"
check "discoveries = 37 (35 legacy + 1 shadow + 1 receipted claim)" "$(q 'select count(*) from public.discoveries')" 37
xp > $T/xp3.json
python3 - "$T/xp0.json" "$T/xp3.json" "$SHADOW" "$CLAIM" <<'PY' || fail=1
import json, sys
a, b = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
herbs = {h['id']: h for h in json.load(open('src/data/herbs.json'))['herbs']}
want = {'alice': herbs[sys.argv[3]]['xp'], 'bob': herbs[sys.argv[4]]['xp']}
bad = False
for u in a:
    d = b[u]['xp'] - a[u]['xp']; w = want.get(u.split('@')[0], 0)
    if d != w: print(f"FAIL  final XP delta for {u}: {d} (want {w})"); bad = True
if bad: sys.exit(1)
print(f"ok    final: XP differs from the legacy XP only by the two NEW cards (alice +{want['alice']}, bob +{want['bob']}); nobody lost XP")
PY

echo "== Board: what 0019 changes (journal points -> 0; discovery and challenge points untouched)"
python3 - "$T/board_before.json" "$T/board_after.json" <<'PY' || fail=1
import json, sys
a = {r['display_name']: r for r in json.load(open(sys.argv[1]))}
b = {r['display_name']: r for r in json.load(open(sys.argv[2]))}
assert a.keys() == b.keys(), (a.keys(), b.keys())
print(f"   {'player':<14}{'journal n':>10}{'before':>8}{'after':>7}{'change':>8}  {'disc':>5}{'chal':>6}{'rank before->after':>20}")
bad = False; changed = 0
for n in sorted(a):
    x, y = a[n], b[n]
    if (x['discovery_points'], x['challenge_points'], x['discoveries'], x['challenges'], x['journal_entries'], x['photo_backed_entries']) != \
       (y['discovery_points'], y['challenge_points'], y['discoveries'], y['challenges'], y['journal_entries'], y['photo_backed_entries']):
        print(f"FAIL  {n}: something other than journal points changed"); bad = True
    if y['journal_points'] != 0 or y['points'] != x['points'] - x['journal_points']:
        print(f"FAIL  {n}: after != before - journal"); bad = True
    changed += x['points'] != y['points']
    print(f"   {n:<14}{x['journal_entries']:>10}{x['points']:>8}{y['points']:>7}{y['points']-x['points']:>8}  {x['discovery_points']:>5}{x['challenge_points']:>6}{str(x['standing'])+' -> '+str(y['standing']):>20}")
if bad: sys.exit(1)
print(f"ok    0019 changed only journal_points; {changed} listed player(s) lose points; Dave (not a participant) is not on the board at all")
PY

echo "== SHADOW METRIC SQL (read-only files in docs/release/sql/prod) run against the state above"
SQLD=docs/release/sql/prod
for f in 10_baseline_counts_readonly 20_shadow_daily_readonly 30_enforcement_readiness_readonly 40_step_verify_readonly; do
  PGOPTIONS="-c default_transaction_read_only=on" "${P[@]}" -At -F "|" -f $SQLD/$f.sql > $T/$f.out 2>$T/$f.err || { bad "$f.sql failed: $(cat $T/$f.err)"; continue; }
  ok "$f.sql executes in a READ ONLY transaction ($(wc -l < $T/$f.out) row(s))"
done
check "10: discoveries=37 users=6 enforcing=t" "$(cut -d'|' -f1,2,14 $T/10_baseline_counts_readonly.out)" "6|37|true"
check "20: sessions opened/consumed, receipts issued/claimed, new, unreceipted (today's row)" "$(tail -1 $T/20_shadow_daily_readonly.out | cut -d'|' -f2,3,6,7,9,10,11)" "1|1|1|1|2|1|1"
echo "   readiness table:"; sed 's/^/     /' $T/30_enforcement_readiness_readonly.out | cut -c1-200
check "40: no WRONG verdict in the structural verify after the full plan" "$(grep -c '|WRONG|' $T/40_step_verify_readonly.out || true)" 0
check "30: G5 (new-client unreceipted) PASS" "$(grep '^G5|' $T/30_enforcement_readiness_readonly.out | awk -F'|' '{print $5}')" PASS
check "30: G6 (below-floor receipts) PASS" "$(grep '^G6|' $T/30_enforcement_readiness_readonly.out | awk -F'|' '{print $5}')" PASS
check "30: G9 (switch must be OFF) FAIL because the test turned it ON" "$(grep '^G9|' $T/30_enforcement_readiness_readonly.out | awk -F'|' '{print $5}')" FAIL
check "30: I1/I2 see the one old-path insert (alice, shadow period)" "$(grep -E '^I[12]\|' $T/30_enforcement_readiness_readonly.out | awk -F'|' '{printf $3 " "}')" "1 1 "
check "30: overall is NOT READY (window and sample are tiny)" "$(grep '^READY' $T/30_enforcement_readiness_readonly.out | awk -F'|' '{print $5}')" "NOT READY: a gate FAILED"

echo "== ROLLBACKS (each undoes only what the plan says; no player row is ever deleted)"
RB=docs/release/sql/prod; python3 scripts/prod-plan/gen_rollbacks.py >/dev/null
git diff --quiet -- $RB 2>/dev/null && ok "committed 0018/0019 rollback files equal their generator output" || echo "   (note: rollback files differ from HEAD; commit the regenerated ones)"
cmp -s docs/discoveries/sql/0016_rollback.sql $RB/0016_rollback.sql && ok "prod/0016_rollback.sql is byte-identical to docs/discoveries/sql/0016_rollback.sql" || bad "0016_rollback copies differ"
defs() { q "select md5(string_agg(pg_get_functiondef(p.oid), '' order by p.oid::regprocedure::text)) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ($1)"; }
CNT=$(counts); SW="$(q 'select enforce from public.discovery_enforcement')"
# (a) switch OFF: instant, deletes nothing, receipts and grandfather rows survive, unreceipted insert accepted again
"${P[@]}" -At -c "set role service_role; select public.set_discovery_enforcement(false, null, 'x')" >/dev/null
check "set_discovery_enforcement(false) -> switch OFF" "$(q 'select enforce from public.discovery_enforcement')" f
check "OFF kept every grandfather row (36) and the claimed receipt (1)" "$(q 'select (select count(*) from public.discovery_grandfathered)||$$/$$||(select count(*) from public.capture_receipts where claimed_at is not null)')" "36/1"
check "OFF changed no player row count" "$(counts)" "$CNT"
"${P[@]}" -c "do \$\$ begin perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000d4',true); set local role authenticated; insert into public.discoveries (user_id,herb_id) values ('00000000-0000-0000-0000-0000000000d4','$REFUSED'); reset role; raise exception 'rollback_probe'; exception when others then reset role; if sqlerrm <> 'rollback_probe' then raise exception 'FAIL %', sqlerrm; end if; end \$\$" && ok "OFF: unreceipted insert accepted again (probe rolled back)"
# (b) 0019 rollback restores the 0013 body (= what re-running 0013 yields) and the 15-point journal
"${P[@]}" -f $RB/0019_rollback.sql >/dev/null; R=$(defs "'leaderboard_standings'"); mig 0013_leaderboard_integrity.sql; S=$(defs "'leaderboard_standings'")
check "0019_rollback body == the 0013 body" "$R" "$S"
check "after 0019 rollback Alice's journal points are back (120)" "$(q "select journal_points from public.leaderboard_standings(null,10) where display_name='Alice Fern'")" 120
mig 0019_leaderboard_journal_zero.sql
# (c) 0018 rollback restores the 0016 bodies
"${P[@]}" -f $RB/0018_rollback.sql >/dev/null; R=$(defs "'capture_config','issue_capture_receipts','claim_discovery'"); mig 0016_discovery_capture_enforcement.sql; S=$(defs "'capture_config','issue_capture_receipts','claim_discovery'")
check "0018_rollback bodies == the 0016 bodies" "$R" "$S"
check "after 0018 rollback the floor is gone from capture_config" "$(q "select (public.capture_config() ? 'receipt_min_score')")" f
mig 0018_receipt_confidence_floor.sql
check "0018 re-applied: floor back" "$(q "select public.capture_config() ->> 'receipt_min_score'")" 0.15
# (d) 0017 rollback drops the gate and no row
"${P[@]}" -f $RB/0017_rollback.sql >/dev/null
check "0017 rollback: trigger gone" "$(q "select count(*) from pg_trigger where tgname='research_daily_gate_trg'")" 0
check "0017 rollback: research rows and offers untouched" "$(counts)" "$CNT"
mig 0017_daily_research_offers.sql
# (e) 0016 structural rollback keeps tables and rows
"${P[@]}" -f $RB/0016_rollback.sql >/dev/null
check "0016 rollback: gate trigger gone" "$(q "select count(*) from pg_trigger where tgname in ('discoveries_capture_gate_trg','learned_requires_discovery_trg','mastered_requires_discovery_trg')")" 0
check "0016 rollback: capture tables and every discovery survive (37 grandfathered: step (c) re-ran 0016 with the switch OFF, which grandfathers the bob claim)" "$(q "select (select count(*) from public.capture_receipts)||'/'||(select count(*) from public.discovery_grandfathered)||'/'||(select count(*) from public.discoveries)")" "1/37/37"
check "0016 rollback: recorded_at column remains (additive)" "$(q "select count(*) from information_schema.columns where table_name='discoveries' and column_name='recorded_at'")" 1
# (f) 0014 rollback
"${P[@]}" -f $RB/0014_rollback.sql >/dev/null
check "0014 rollback: confirm_scan gone, scans untouched" "$(q "select (to_regprocedure('public.confirm_scan(text,text,text,numeric,text,text,text)') is null)::text")" true
untouched "after all rollbacks"
echo
if [ $fail = 0 ]; then echo "ALL PRODUCTION-PLAN CHECKS PASSED (baseline=$BASELINE)"; else echo "PRODUCTION-PLAN CHECKS FAILED"; exit 1; fi
