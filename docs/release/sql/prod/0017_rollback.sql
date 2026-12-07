-- 0017_rollback.sql  APPLY-ONLY-ON-DECISION. Removes the daily-offer gate. Deletes NO row (research_daily_offers and every research_completions row stay).
-- ORDER MATTERS: redeploy the PREVIOUS herbdex-action FIRST. The current herbdex-action calls record_daily_offers / complete_daily_research,
-- which this file drops; with the new function still deployed every reconcile that touches a daily would error.
begin;
drop trigger if exists research_daily_gate_trg on public.research_completions;
drop function if exists public.research_daily_gate();
drop function if exists public.complete_daily_research(uuid, text, timestamptz);
drop function if exists public.record_daily_offers(uuid, text[], integer);
drop function if exists public.open_daily_offers(uuid);
drop function if exists public.daily_completions_today(uuid);
drop function if exists public.daily_research_lock(uuid);
drop function if exists public.server_board_day();
drop function if exists public.daily_board_size();
commit;
