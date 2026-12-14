-- 0027: Field Research is retired. No NEW research_completions row is ever stored.
--
-- Owner decision, 2026-12-14. The screen was removed and the engine kept paying XP and Field Board
-- points for challenges nobody could see. The app and `herbdex-action` now record no new completion
-- (RESEARCH_RETIRED in src/lib/research.ts); this migration repeats the rule in the database so a
-- stale deployed function, an old client or any other writer cannot add one either.
--
-- ADDITIVE AND NON-DESTRUCTIVE.
--   * Existing rows are never touched: each keeps its XP (XP is summed from them), its Field Board
--     points (leaderboard_standings() still counts them, unchanged) and the achievements it unlocked.
--   * Nothing is rescored and nothing is revoked.
--   * The Field Board SQL and its constants are NOT changed: a score still counts research_completions
--     rows, and no new row can now be written, so no new research points can arise.
--
-- THE ROW IS SKIPPED, NOT REFUSED. A BEFORE INSERT trigger that returns NULL drops the row silently, so
-- an older herbdex-action that still tries to record one degrades to "nothing recorded" rather than a
-- 500 that would also block the mastery write beside it. It is named so it sorts before
-- research_daily_gate_trg (0017) and decides first.
--
-- To re-open research one day: `drop trigger research_00_retired_trg on public.research_completions;`
-- and flip RESEARCH_RETIRED.

create or replace function public.research_retired_gate()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  return null;
end $$;

drop trigger if exists research_00_retired_trg on public.research_completions;
create trigger research_00_retired_trg
  before insert on public.research_completions
  for each row execute function public.research_retired_gate();

revoke all on function public.research_retired_gate() from public, anon, authenticated;
