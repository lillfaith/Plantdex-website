-- 0020_eligible_cards.sql  (ADDITIVE; NOT applied to any project; TEST first, never production without the owner)
--
-- WHY: public.is_catalogue_herb() (0013) hard-codes the 54 card ids in an array. Every table check
-- that calls it (discoveries, learned, mastered, sightings, capture_receipts via 0016) and
-- is_research_task() (daily:*:<herb>) therefore rejects a card the app knows but this array does
-- not. A new card needed a new migration that re-listed all of them.
--
-- WHAT: a table of eligible card ids, and is_catalogue_herb() reads it. Seeded here with exactly
-- the 54 ids 0013 listed, so behaviour is UNCHANGED on apply. The 85 draft expansion cards are NOT
-- here: a TEST project adds them with supabase/seeds/test-expansion-85.sql, and a later reviewed
-- activation adds ids by plain INSERT (no migration). Nothing is deleted, rewritten or validated:
-- existing NOT VALID constraints are untouched and existing rows are never re-checked.
--
-- WHO MAY WRITE: nobody through the API. RLS is on with no policy and every client privilege is
-- revoked; the function is SECURITY DEFINER so it can read the table for any caller. Rows are
-- inserted by an operator in the SQL editor / migration runner only.
-- 0013's own list stays in 0013 (history); src/lib/eligible-cards-schema.test.ts pins this file.

create table if not exists public.eligible_cards (
  card_id text primary key check (card_id ~ '^[a-z0-9-]+$' and char_length(card_id) <= 80),
  collection_id text not null check (collection_id ~ '^[a-z0-9-]+$'),
  added_at timestamptz not null default now()
);

alter table public.eligible_cards enable row level security;
revoke all on public.eligible_cards from anon, authenticated;

insert into public.eligible_cards (card_id, collection_id) values
  ('taraxacum-officinale', 'collection-01'),
  ('rumex-obtusifolius', 'collection-01'),
  ('solidago-canadensis', 'collection-01'),
  ('ambrosia-artemisiifolia', 'collection-01'),
  ('chenopodium-album', 'collection-01'),
  ('portulaca-oleracea', 'collection-01'),
  ('alliaria-petiolata', 'collection-01'),
  ('urtica-dioica', 'collection-01'),
  ('oxalis-stricta', 'collection-01'),
  ('trifolium-pratense', 'collection-01'),
  ('lamium-purpureum', 'collection-01'),
  ('viola-sororia', 'collection-01'),
  ('stellaria-media', 'collection-01'),
  ('plantago-major', 'collection-01'),
  ('galium-aparine', 'collection-01'),
  ('glechoma-hederacea', 'collection-01'),
  ('acer-spp', 'collection-01'),
  ('rubus-spp', 'collection-01'),
  ('rumex-acetosella', 'collection-01'),
  ('rhus-spp', 'collection-01'),
  ('cichorium-intybus', 'collection-01'),
  ('arctium-lappa', 'collection-01'),
  ('mentha-canadensis', 'collection-01'),
  ('nepeta-cataria', 'collection-01'),
  ('capsella-bursa-pastoris', 'collection-01'),
  ('prunella-vulgaris', 'collection-01'),
  ('verbascum-thapsus', 'collection-01'),
  ('equisetum-arvense', 'collection-01'),
  ('allium-vineale', 'collection-01'),
  ('fragaria-virginiana', 'collection-01'),
  ('sambucus-spp', 'collection-01'),
  ('hypericum-perforatum', 'collection-01'),
  ('achillea-millefolium', 'collection-01'),
  ('impatiens-capensis', 'collection-01'),
  ('melissa-officinalis', 'collection-01'),
  ('monarda-fistulosa', 'collection-01'),
  ('rosa-spp', 'collection-01'),
  ('salix-spp', 'collection-01'),
  ('geranium-maculatum', 'collection-01'),
  ('lonicera-japonica', 'collection-01'),
  ('pinus-spp', 'collection-01'),
  ('morus-spp', 'collection-01'),
  ('passiflora-incarnata', 'collection-01'),
  ('lactuca-serriola', 'collection-01'),
  ('quercus-spp', 'collection-01'),
  ('echinacea-purpurea', 'field-cards'),
  ('typha-latifolia', 'field-cards'),
  ('oenothera-biennis', 'field-cards'),
  ('lindera-benzoin', 'field-cards'),
  ('hamamelis-virginiana', 'field-cards'),
  ('malva-neglecta', 'field-cards'),
  ('silybum-marianum', 'field-cards'),
  ('verbena-hastata', 'field-cards'),
  ('callicarpa-americana', 'field-cards')
on conflict (card_id) do nothing;

-- Same signature as 0013. STABLE (it reads a table), not IMMUTABLE as before.
create or replace function public.is_catalogue_herb(p text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eligible_cards e where e.card_id = p)
$$;
-- A definer function must not be callable by anon (a Supabase default grant). Signed-in callers keep the
-- execute they already have (the CHECK constraints run as the inserting role), and service_role likewise;
-- `create or replace` preserves the existing ACL, so they are not re-granted here.
revoke all on function public.is_catalogue_herb(text) from public, anon;
