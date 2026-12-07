-- 0014_rollback.sql  APPLY-ONLY-ON-DECISION. Drops the confirm_scan function. No table or row is touched.
-- Only safe while NEXT_PUBLIC_CONFIRM_SCAN_RPC is off in the deployed client (the plan ships it off). A client with the flag on falls
-- back to the delete-then-insert mitigation when the function is missing (PGRST202 / 42883), so even then nothing breaks.
drop function if exists public.confirm_scan(text, text, text, numeric, text, text, text);
