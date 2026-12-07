-- 0018 on AMBIGUOUS identifications: the floor is per candidate. Local PG only.
\set ON_ERROR_STOP on
create or replace function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL  %', label; end if; raise notice 'ok    %', label; end $$;

do $$
declare
  u uuid := '00000000-0000-0000-0000-0000000000f2';
  sid uuid; nonce text; r jsonb; c jsonb; ids text[];
  item text := '{"herb_id":"%s","observed_taxon_key":"x","observed_taxon_rank":"species","eligibility":"%s","rank_position":"%s","species_confidence":"low","score":%s}';
begin
  insert into auth.users (id, email) values (u, 'f2@example.invalid') on conflict do nothing;
  perform set_config('request.jwt.claim.sub', u::text, true);
  set local role authenticated; r := public.open_capture_session(); reset role;
  sid := (r ->> 'session_id')::uuid; nonce := r ->> 'nonce';
  perform public.consume_capture_session(u, sid, nonce, 'obs_f2', array[repeat('b',64)]);

  -- Several close candidates + a below-floor listed one + genus card at the floor + a 0.1499 leader of a different card.
  r := public.issue_capture_receipts(u, sid, ('[' ||
    format(item, 'plantago-major', 'exact', 'top', '0.31') || ',' ||
    format(item, 'taraxacum-officinale', 'exact', 'listed', '0.29') || ',' ||
    format(item, 'urtica-dioica', 'exact', 'listed', '0.14') || ',' ||
    format(item, 'rumex-obtusifolius', 'genusCard', 'listed', '0.15') || ',' ||
    format(item, 'achillea-millefolium', 'genusCard', 'listed', '0.1499') || ']')::jsonb);
  select array_agg(x ->> 'herb_id' order by x ->> 'herb_id') into ids from jsonb_array_elements(r) x;
  perform pg_temp.ok('close candidates and a genus card AT 0.15 are issued; 0.14 and 0.1499 are not',
    ids = array['plantago-major','rumex-obtusifolius','taraxacum-officinale']);

  -- Selecting the NON-leading candidate above the floor claims; below the floor there is no receipt to claim.
  perform set_config('request.jwt.claim.sub', u::text, true); set local role authenticated;
  c := public.claim_discovery((select x ->> 'id' from jsonb_array_elements(r) x where x ->> 'herb_id' = 'taraxacum-officinale'));
  perform pg_temp.ok('a listed (non-leading) candidate above the floor claims', (c ->> 'ok')::boolean);
  c := public.claim_discovery('rcpt_' || repeat('9',32));
  perform pg_temp.ok('a below-floor candidate has no receipt: claim refused', coalesce((c ->> 'ok')::boolean, false) = false);
  reset role;
  perform pg_temp.ok('no discovery for urtica-dioica (0.14) or achillea (0.1499)',
    not exists (select 1 from public.discoveries where user_id = u and herb_id in ('urtica-dioica','achillea-millefolium')));

  -- All candidates below the floor (low-score leader): nothing is issued at all.
  perform set_config('request.jwt.claim.sub', u::text, true); set local role authenticated; r := public.open_capture_session(); reset role;
  perform public.consume_capture_session(u, (r ->> 'session_id')::uuid, r ->> 'nonce', 'obs_f2b', array[repeat('c',64)]);
  r := public.issue_capture_receipts(u, (r ->> 'session_id')::uuid, ('[' ||
    format(item, 'trifolium-pratense', 'exact', 'top', '0.12') || ',' ||
    format(item, 'oxalis-stricta', 'exact', 'listed', '0.11') || ']')::jsonb);
  perform pg_temp.ok('a low-score leader and its weaker runner-up earn no receipt', jsonb_array_length(r) = 0);
end $$;
