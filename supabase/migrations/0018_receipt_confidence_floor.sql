-- 0018_receipt_confidence_floor.sql            *** DRAFT. TEST PROJECT ONLY. NOT APPLIED. ***
--
-- Depends on 0016. WHY: `issue_capture_receipts` and `claim_discovery` ignored the provider's score, so a
-- ~1% candidate earned a receipt and unlocked a card. This adds ONE floor, enforced in the database:
--   * `capture_config().receipt_min_score` (0.15) is the single constant; src/lib/observation-capture-receipt.ts
--     mirrors it (RECEIPT_MIN_SCORE) and a test holds them equal.
--   * `capture_receipts.score` records the provider score the receipt was issued on (nullable: rows issued
--     before this migration have none).
--   * `issue_capture_receipts` skips any item whose score is missing or below the floor.
--   * `claim_discovery` refuses a NEW claim on a receipt with a missing/low score (`receipt_ineligible`).
--     A receipt already claimed stays valid for ever (no revocation, no rescoring).
-- Does NOT: turn enforcement on, change any policy, delete or rewrite any row. Re-runnable.
-- Decision record: docs/release/receipt-confidence-decision.md. Production is NOT authorised by this file.

alter table public.capture_receipts add column if not exists score numeric;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'capture_receipts_score_range') then
    alter table public.capture_receipts
      add constraint capture_receipts_score_range check (score is null or (score >= 0 and score <= 1));
  end if;
end $$;

create or replace function public.capture_config()
returns jsonb language sql immutable set search_path = '' as $$
  select pg_catalog.jsonb_build_object(
    'ttl_s', 600,
    'min_capture_ms', 0,
    'receipt_ttl_days', 30,
    'max_open_sessions', 3,
    'max_sessions_per_day', 60,
    'min_images', 1,
    'max_images', 3,
    -- The receipt confidence floor. ONE place; owner-reviewable.
    'receipt_min_score', 0.15
  )
$$;

create or replace function public.issue_capture_receipts(p_user uuid, p_session uuid, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cfg jsonb := public.capture_config();
  v_min numeric := (v_cfg ->> 'receipt_min_score')::numeric;
  v_now timestamptz := pg_catalog.now();
  s public.capture_sessions%rowtype;
  it jsonb;
  v_id text;
  v_score numeric;
  v_out jsonb := '[]'::jsonb;
begin
  select * into s from public.capture_sessions
   where id = p_session and user_id = p_user and consumed_at is not null;
  if not found or s.observation_id is null or pg_catalog.jsonb_typeof(p_items) is distinct from 'array' then
    return v_out;
  end if;
  for it in select * from pg_catalog.jsonb_array_elements(p_items) loop
    begin
      -- Fail closed: a missing, non-numeric or low score earns nothing.
      if pg_catalog.jsonb_typeof(it -> 'score') is distinct from 'number' then continue; end if;
      v_score := (it ->> 'score')::numeric;
      if v_score < v_min or v_score > 1 then continue; end if;
      v_id := 'rcpt_' || pg_catalog.replace(gen_random_uuid()::text, '-', '');
      insert into public.capture_receipts (
        id, user_id, session_id, observation_id, herb_id, observed_taxon_key, observed_taxon_rank,
        eligibility, rank_position, species_confidence, score, issued_at, expires_at)
      values (
        v_id, p_user, p_session, s.observation_id, it ->> 'herb_id', it ->> 'observed_taxon_key',
        it ->> 'observed_taxon_rank', it ->> 'eligibility', it ->> 'rank_position',
        it ->> 'species_confidence', v_score, v_now,
        v_now + pg_catalog.make_interval(days => (v_cfg ->> 'receipt_ttl_days')::int))
      on conflict (observation_id, herb_id) do nothing;
    exception when check_violation or not_null_violation or invalid_text_representation then
      continue;
    end;
    select r.id into v_id from public.capture_receipts r
     where r.observation_id = s.observation_id and r.herb_id = it ->> 'herb_id' and r.user_id = p_user;
    if v_id is not null then
      v_out := v_out || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'id', v_id, 'herb_id', it ->> 'herb_id', 'rank_position', it ->> 'rank_position'));
    end if;
  end loop;
  return v_out;
end $$;

create or replace function public.claim_discovery(p_receipt_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := pg_catalog.now();
  v_min numeric := (public.capture_config() ->> 'receipt_min_score')::numeric;
  r public.capture_receipts%rowtype;
  v_already boolean;
  v_held boolean;
  v_at timestamptz;
begin
  if v_user is null then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  select * into r from public.capture_receipts where id = p_receipt_id and user_id = v_user for update;
  if not found then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_unknown');
  end if;
  if r.eligibility not in ('exact', 'synonym', 'acceptedGroup', 'curatedEquivalent', 'genusCard') then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_ineligible');
  end if;
  v_already := r.claimed_at is not null;
  -- The floor stops a NEW claim only; a receipt already claimed is never revoked.
  if not v_already and (r.score is null or r.score < v_min) then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_ineligible');
  end if;
  if not v_already and v_now > r.expires_at then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_expired');
  end if;
  select exists (select 1 from public.discoveries d where d.user_id = v_user and d.herb_id = r.herb_id)
    into v_held;
  begin
    if not v_already then
      update public.capture_receipts set claimed_at = v_now where id = r.id and claimed_at is null;
    end if;
    if not v_held then
      insert into public.discoveries (user_id, herb_id, discovered_at)
        values (v_user, r.herb_id, v_now)
        on conflict do nothing;
    end if;
  exception when check_violation then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'collection_limit_reached');
  end;
  select d.discovered_at into v_at from public.discoveries d
   where d.user_id = v_user and d.herb_id = r.herb_id;
  return pg_catalog.jsonb_build_object('ok', true,
    'status', case when v_already then 'already_claimed' when v_held then 'already_held' else 'claimed' end,
    'herb_id', r.herb_id, 'discovered_at', v_at);
end $$;

revoke all on function public.issue_capture_receipts(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.issue_capture_receipts(uuid, uuid, jsonb) to service_role;
revoke all on function public.claim_discovery(text) from public, anon;
grant execute on function public.claim_discovery(text) to authenticated;
