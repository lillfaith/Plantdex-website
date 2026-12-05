# Daily research offers: deployment plan

Status: CODE ONLY. Nothing here has been applied, deployed or run against any Supabase project (TEST or
production). Branch `coord/daily-offers`, stacked on `agent/quests/research-board-scope`.

## What changed

Problem: `herbdex-action` accepted client-supplied `dailyTaskIds` as proof a daily was "offered"
(up to 4,500 XP from 180 ids; crosses four Field Card thresholds).

Fix, both parts, in the database and the function:

- **Option B, server-authoritative offers.** Migration `0017_daily_research_offers.sql` adds
  `research_daily_offers` (clients may read their own rows, nothing else). `record_daily_offers()` is the only
  writer; it takes the board day from the server's UTC clock, fills the board once per UTC day and never above
  `daily_board_size()` (3). `herbdex-action` no longer reads request ids: it picks offers itself with
  `pickDailyTasks` over the world it read, records them, reconciles research against STANDING tasks plus the
  account's OPEN server offers only, and pays dailies through `complete_daily_research()`.
- **Option A, per-day cap.** `complete_daily_research()` and a BEFORE INSERT trigger on `research_completions`
  (binding every role) refuse a daily that was never offered and refuse more than `daily_board_size()` daily
  completions per server UTC day. The trigger also stamps `completed_at` with the server clock on new dailies
  (a back-dated row could dodge the cap). Standing tasks and existing rows are not touched; legacy dailies are
  never re-checked and need no backfill.
- Everything runs under one per-account `pg_advisory_xact_lock`, so parallel, retried and replayed requests
  serialise. Replays return `already`.
- Reward amounts are unchanged (`RESEARCH_XP.daily` = 25). No earned XP is altered.

Response additions from `herbdex-action`: `dailyOffers: string[]` (open offers plus today's ticked ones) and
`boardDay: string` (UTC `YYYY-MM-DD`). `dailyTaskIds` stays in the request interface as deprecated and ignored;
only the count of ignored ids is logged (`herbdex-action: ignored N legacy dailyTaskIds`).

Code map: `supabase/functions/herbdex-action/handler.ts` (pure, injectable), `index.ts` (thin wiring),
`remote-herbdex-storage.ts` (sends `{}`), `HerbdexProvider.tsx` (scope + `setServerBoard`, `refreshBoard` for the
signed-out scope only), `export-account-data.ts` and `delete-account` (new table in both lists).

## Owner decision flagged: the signed-in board now resets at UTC midnight

The old board used the device's local date. The server cannot trust a client date, and the Field Board already
uses a UTC day for its caps. For a signed-in account the board fills once per UTC day; a carried-over unfinished
offer stays until done (no expiry, no streak, as before). User-visible effect: in the Americas the new board
appears in the late afternoon or evening local time; in Asia/Oceania in the morning. The cap counts completions
per UTC day, so a player completing three before UTC midnight and three after can be paid six in one local day
(honestly offered, so within design). Signed-out ('device' scope) keeps the local board unchanged and pays
nothing server-side.

## Deployment order (each step is a separate owner action)

1. **Migration on TEST** with the run-migration workflow: `0017_daily_research_offers.sql`. It is idempotent and
   additive (one table, helper functions, one trigger). Needs 0001-0013 (research_completions).
2. **Read-only verification on TEST** (below).
3. **Deploy `herbdex-action` to TEST** (and `delete-account`, which gained a table). The function reads
   `research_daily_offers` and calls the new RPCs, so it MUST NOT be deployed before step 1: it would fail every
   reconcile (500) for signed-in players until the table exists.
4. **Client** (static export) after the function. Order function-before-client is safe either way: the client
   treats the new fields as optional.
5. Run the live matrix on TEST. Only then repeat 1-4 on production, as the owner decides.

### What an old client experiences during the gap

- Old client + old function (before step 3): unchanged.
- Old client + NEW function: still sends `dailyTaskIds`; they are ignored. It keeps a locally computed board, so
  it sees tasks that were never offered and they never pay; tasks the server offered pay when satisfied, even if
  the old client does not show them. Mastery, standing research and achievements are unaffected. It does not call
  `setServerBoard`, so its board is stale until it updates. No errors.
- NEW client + old function: no `dailyOffers` in the answer, so `setServerBoard` is not called; the signed-in
  board is empty until step 3 (the client never tops up a signed-in board locally). Dailies pay as the old
  function pays them. Avoid this window by deploying the function first.

## Verification (read-only)

```sql
select proname, prosecdef from pg_proc where proname in
  ('record_daily_offers','complete_daily_research','research_daily_gate','daily_board_size');
select tgname from pg_trigger where tgrelid = 'public.research_completions'::regclass and not tgisinternal;
select policyname, cmd from pg_policies where tablename = 'research_daily_offers';        -- one: SELECT
select has_function_privilege('authenticated','public.record_daily_offers(uuid,text[],integer)','execute'); -- f
select has_function_privilege('anon','public.complete_daily_research(uuid,text,timestamptz)','execute');    -- f
select count(*) from public.research_daily_offers;     -- 0 right after the migration
```
Local evidence (throwaway PostgreSQL 16): `bash scripts/test_migration.sh supabase/migrations/0017_daily_research_offers.sql supabase/tests/0017_daily_research_offers.test.sql`
(34 assertions plus 4 parallel-session races).

## TEST live matrix (to run later, two real TEST accounts)

1. Hostile ids: invoke `herbdex-action` with `{"dailyTaskIds": [<all 180>]}` on an account with every card
   found/learned/sighted/mastered: no daily rows, XP unchanged.
2. Direct insert: with the account's own JWT, `insert into research_completions` a `daily:` id and an offer id:
   both refused (no insert policy). Service-role insert of an unoffered daily: refused by the trigger.
3. Over-cap: satisfy 4+ offered tasks (offers are capped at 3 per day, so seed extra offers in a scratch TEST
   account via SQL) and confirm at most 3 daily rows with today's UTC date.
4. Concurrency: from two accounts, and from one account with ~10 parallel invokes, confirm exactly the offered
   tasks pay once and derived XP is stable on replay.
5. Cross-account: A's offered task id cannot be completed by B (`complete_daily_research(B, A's id)` returns
   `not_offered`; B's reconcile never offers it).
6. Legit daily: satisfy an offered task, reconcile: 25 XP, `completedResearchIds` contains it; second invoke pays
   nothing; the next UTC day offers a new board.
7. Old client: an old bundle against the new function: no error, no unoffered payment.
8. Export and delete: the export includes `researchDailyOffers`; deletion removes the rows.

## Rollback

Function: redeploy the previous `herbdex-action` (it works against the new schema: standing writes are
unchanged, and its daily upserts would be refused by the trigger, which is the intended safety). Database:
```sql
drop trigger if exists research_daily_gate_trg on public.research_completions;
drop function if exists public.record_daily_offers(uuid, text[], integer);
drop function if exists public.complete_daily_research(uuid, text, timestamptz);
drop function if exists public.research_daily_gate();
-- the table and its rows are left in place (cascade-deleted with accounts); drop only if wanted:
-- drop table public.research_daily_offers;
```
Never delete `research_completions` rows. Rolling back the function without dropping the trigger keeps the
exploit closed.

## Migration impact

Additive; no rewrite of any existing row; no backfill. Existing completed dailies keep their dates and still
pay their XP forever. Accounts with open client-side boards simply receive a server board on their next
reconcile; tasks that were on a local board but never recorded server-side stop paying (they were the
unverifiable ones).

## Compatibility with the camera-required collecting branches

`agent/scan/camera-only-collect`, `coord/discovery-rollback`, `ui/scan-route-no-manual`,
`agent/discoveries/import-untrusted`: independent of 0017 (different tables; 0016 gates `discoveries`,
`learned`, `mastered`, this gates `research_completions`). Order constraints:
- 0017 does not depend on 0016 and 0016 does not depend on 0017; either order works.
- `herbdex-action`, `HerbdexProvider.tsx`, `remote-herbdex-storage.ts` and `storage.ts` are touched by
  `coord/discovery-rollback` as well: the diffs here are small and localised (provider: scope + one
  `setServerBoard` call; storage adapter: the invoke body; storage.ts: two optional fields). Expect a textual
  merge conflict in `HerbdexProvider.tsx`/`remote-herbdex-storage.ts` only; resolve by keeping both.
- When 0016 enforcement is ON, a daily whose precondition needs a new discovery pays only after that discovery
  exists; the offers logic reads the server's own rows, so it follows automatically.

## Open owner decisions

1. UTC board day for signed-in accounts (above). Alternative: a stored per-account timezone, which the server
   would have to trust.
2. Cap of 3 per UTC day equals the board size; a player who legitimately finishes a carried-over board at 23:59
   and a fresh one at 00:01 UTC is paid for both. Acceptable?
3. `src/lib/leaderboard-integrity.test.ts` (discoveries lane) still pins `index.ts` text (the `slice(0, MAX_DAILY_TASK_IDS)` line and
   `needsDerivedWrite && !SUPABASE_SERVICE_ROLE_KEY`). Both were kept true, but the first now bounds a log
   count only; the owning lane should retire that assertion in favour of `herbdex-action-handler.test.ts`.
4. Deploying and applying anything: not authorised by this document.
