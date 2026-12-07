-- 0018: receipts below the confidence floor are never issued and never claimable. Local PG only.
\set ON_ERROR_STOP on
create or replace function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL  %', label; end if; raise notice 'ok    %', label; end $$;

do $$
declare
  u uuid := '00000000-0000-0000-0000-0000000000f1';
  sid uuid; nonce text; r jsonb; rid text; c jsonb;
  item text := '{"herb_id":"%s","observed_taxon_key":"x","observed_taxon_rank":"species","eligibility":"exact","rank_position":"%s","species_confidence":"low"%s}';
begin
  insert into auth.users (id, email) values (u, 'f1@example.invalid') on conflict do nothing;
  perform pg_temp.ok('config carries the floor', (public.capture_config() ->> 'receipt_min_score')::numeric = 0.15);

  perform set_config('request.jwt.claim.sub', u::text, true);
  set local role authenticated;
  r := public.open_capture_session();
  reset role;
  sid := (r ->> 'session_id')::uuid; nonce := r ->> 'nonce';
  perform public.consume_capture_session(u, sid, nonce, 'obs_f1', array[repeat('a',64)]);

  r := public.issue_capture_receipts(u, sid, ('[' ||
    format(item, 'plantago-major', 'top', ',"score":0.01') || ',' ||
    format(item, 'taraxacum-officinale', 'listed', ',"score":0.14') || ',' ||
    format(item, 'urtica-dioica', 'listed', ',"score":"0.9"') || ',' ||
    format(item, 'trifolium-pratense', 'top', '') || ',' ||
    format(item, 'achillea-millefolium', 'top', ',"score":1.5') || ',' ||
    format(item, 'rumex-obtusifolius', 'listed', ',"score":0.15') || ']')::jsonb);
  perform pg_temp.ok('only the receipt AT the floor is issued (0.01, 0.14, string, missing, >1 are not)',
    jsonb_array_length(r) = 1 and r -> 0 ->> 'herb_id' = 'rumex-obtusifolius');
  perform pg_temp.ok('no row exists for a 1% candidate',
    not exists (select 1 from public.capture_receipts where herb_id = 'plantago-major' and user_id = u));

  -- A pre-0018 style row (no score) and a below-floor row planted directly must still be refused at claim.
  insert into public.capture_receipts (id, user_id, session_id, observation_id, herb_id, observed_taxon_key,
    observed_taxon_rank, eligibility, rank_position, species_confidence, score, expires_at)
  values ('rcpt_' || repeat('1',32), u, sid, 'obs_f1', 'plantago-major', 'x', 'species', 'exact', 'top', 'low', 0.01, now() + interval '1 day'),
         ('rcpt_' || repeat('2',32), u, sid, 'obs_f1', 'urtica-dioica', 'x', 'species', 'exact', 'top', 'low', null, now() + interval '1 day');
  perform set_config('request.jwt.claim.sub', u::text, true);
  set local role authenticated;
  c := public.claim_discovery('rcpt_' || repeat('1',32));
  perform pg_temp.ok('claiming a 1% receipt is refused', c ->> 'code' = 'receipt_ineligible');
  c := public.claim_discovery('rcpt_' || repeat('2',32));
  perform pg_temp.ok('claiming a no-score receipt is refused', c ->> 'code' = 'receipt_ineligible');
  c := public.claim_discovery(r -> 0 ->> 'id');
  perform pg_temp.ok('a receipt at the floor claims', (c ->> 'ok')::boolean);
  c := public.claim_discovery(r -> 0 ->> 'id');
  perform pg_temp.ok('and stays claimable-as-already-claimed (never revoked)', c ->> 'status' = 'already_claimed');
  reset role;
  perform pg_temp.ok('the 1% card was not written', not exists (select 1 from public.discoveries where user_id = u and herb_id = 'plantago-major'));
end $$;
