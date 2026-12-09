-- PRODUCTION SEED: the 80 OWNER-APPROVED expansion cards (#57-141 minus the five held). *** NOT APPLIED. WRITTEN FOR OWNER REVIEW. ***
--
-- Project: production (vygiamigomwlvnwkryyl) ONLY, and only after the owner's separate written approval of public expansion activation
-- (docs/release/expansion/OWNER-APPROVAL.md) and of the artwork/licence for the cards whose art approval is unrecorded.
-- This is NOT the TEST seed (supabase/seeds/test-expansion-approved.sql). That one is refused for production by run-migration.yml; this one
-- lives outside supabase/seeds/ and supabase/migrations/ on purpose, so no workflow can run it by accident. Apply it by pasting it into the
-- production SQL editor, as the operator, after 0020 is applied and verified.
--
-- Generated from src/data/expansion-approved.json (revision content/expansion-85@b9f12870021ce6246c461716ed1ef2e97e809731); the ids and the held list below are that file's.
-- HELD, deliberately absent: eriogonum-fasciculatum, amelanchier-canadensis, artemisia-frigida, balsamorhiza-sagittata, chamerion-angustifolium (#62, #100, #135, #123, #124). The block at the end FAILS the transaction if one is present.
-- Idempotent (ON CONFLICT DO NOTHING). Writes no player data. Rollback: supabase/release/prod-eligible-cards-expansion-80.rollback.sql.
--
-- The collection id matches what TEST holds ('collection-02-draft') so TEST and production can be compared row for row.

begin;

do $$
begin
  if to_regclass('public.eligible_cards') is null then
    raise exception 'eligible_cards does not exist: apply migration 0020 first';
  end if;
  if (select count(*) from public.eligible_cards where collection_id in ('collection-01','field-cards')) <> 54 then
    raise exception 'expected the 54 base cards from 0020 before seeding the expansion';
  end if;
end $$;

insert into public.eligible_cards (card_id, collection_id) values
  ('eupatorium-perfoliatum', 'collection-02-draft'),
  ('eutrochium-fistulosum', 'collection-02-draft'),
  ('ceanothus-americanus', 'collection-02-draft'),
  ('rudbeckia-hirta', 'collection-02-draft'),
  ('pycnanthemum-tenuifolium', 'collection-02-draft'),
  ('parthenium-integrifolium', 'collection-02-draft'),
  ('pseudognaphalium-obtusifolium', 'collection-02-draft'),
  ('nelumbo-lutea', 'collection-02-draft'),
  ('erigeron-annuus', 'collection-02-draft'),
  ('rumex-crispus', 'collection-02-draft'),
  ('plantago-lanceolata', 'collection-02-draft'),
  ('artemisia-vulgaris', 'collection-02-draft'),
  ('leonurus-cardiaca', 'collection-02-draft'),
  ('vernonia-noveboracensis', 'collection-02-draft'),
  ('agastache-foeniculum', 'collection-02-draft'),
  ('claytonia-virginica', 'collection-02-draft'),
  ('polygonatum-biflorum', 'collection-02-draft'),
  ('mitchella-repens', 'collection-02-draft'),
  ('apios-americana', 'collection-02-draft'),
  ('dioscorea-villosa', 'collection-02-draft'),
  ('lepidium-virginicum', 'collection-02-draft'),
  ('potentilla-simplex', 'collection-02-draft'),
  ('trifolium-repens', 'collection-02-draft'),
  ('daucus-carota', 'collection-02-draft'),
  ('scutellaria-lateriflora', 'collection-02-draft'),
  ('monardella-odoratissima', 'collection-02-draft'),
  ('ulmus-rubra', 'collection-02-draft'),
  ('prunus-serotina', 'collection-02-draft'),
  ('juglans-nigra', 'collection-02-draft'),
  ('juniperus-virginiana', 'collection-02-draft'),
  ('asimina-triloba', 'collection-02-draft'),
  ('diospyros-virginiana', 'collection-02-draft'),
  ('cornus-florida', 'collection-02-draft'),
  ('cercis-canadensis', 'collection-02-draft'),
  ('liquidambar-styraciflua', 'collection-02-draft'),
  ('platanus-occidentalis', 'collection-02-draft'),
  ('comptonia-peregrina', 'collection-02-draft'),
  ('fagus-grandifolia', 'collection-02-draft'),
  ('tilia-americana', 'collection-02-draft'),
  ('ilex-vomitoria', 'collection-02-draft'),
  ('morella-cerifera', 'collection-02-draft'),
  ('aralia-spinosa', 'collection-02-draft'),
  ('vitis-rotundifolia', 'collection-02-draft'),
  ('eschscholzia-californica', 'collection-02-draft'),
  ('eriodictyon-californicum', 'collection-02-draft'),
  ('aralia-californica', 'collection-02-draft'),
  ('artemisia-douglasiana', 'collection-02-draft'),
  ('umbellularia-californica', 'collection-02-draft'),
  ('mahonia-aquifolium', 'collection-02-draft'),
  ('frangula-purshiana', 'collection-02-draft'),
  ('gaultheria-shallon', 'collection-02-draft'),
  ('scrophularia-californica', 'collection-02-draft'),
  ('ribes-sanguineum', 'collection-02-draft'),
  ('condea-emoryi', 'collection-02-draft'),
  ('sphaeralcea-ambigua', 'collection-02-draft'),
  ('simmondsia-chinensis', 'collection-02-draft'),
  ('opuntia-engelmannii', 'collection-02-draft'),
  ('prosopis-glandulosa', 'collection-02-draft'),
  ('chilopsis-linearis', 'collection-02-draft'),
  ('anemopsis-californica', 'collection-02-draft'),
  ('salvia-columbariae', 'collection-02-draft'),
  ('encelia-farinosa', 'collection-02-draft'),
  ('ephedra-trifurca', 'collection-02-draft'),
  ('cleomella-serrulata', 'collection-02-draft'),
  ('arctostaphylos-uva-ursi', 'collection-02-draft'),
  ('hibiscus-moscheutos', 'collection-02-draft'),
  ('populus-tremuloides', 'collection-02-draft'),
  ('artemisia-tridentata', 'collection-02-draft'),
  ('shepherdia-canadensis', 'collection-02-draft'),
  ('glycyrrhiza-lepidota', 'collection-02-draft'),
  ('grindelia-squarrosa', 'collection-02-draft'),
  ('amorpha-canescens', 'collection-02-draft'),
  ('dalea-purpurea', 'collection-02-draft'),
  ('echinacea-angustifolia', 'collection-02-draft'),
  ('serenoa-repens', 'collection-02-draft'),
  ('bidens-alba', 'collection-02-draft'),
  ('bacopa-monnieri', 'collection-02-draft'),
  ('smilax-bona-nox', 'collection-02-draft'),
  ('rhododendron-groenlandicum', 'collection-02-draft'),
  ('vaccinium-vitis-idaea', 'collection-02-draft')
on conflict (card_id) do nothing;

do $$
declare n int; h int;
begin
  select count(*) into n from public.eligible_cards where collection_id = 'collection-02-draft';
  select count(*) into h from public.eligible_cards where card_id in ('eriogonum-fasciculatum', 'amelanchier-canadensis', 'artemisia-frigida', 'balsamorhiza-sagittata', 'chamerion-angustifolium');
  if n <> 80 then raise exception 'expected 80 expansion cards, found %', n; end if;
  if h <> 0 then raise exception 'a HELD card is eligible (% rows)', h; end if;
  if (select count(*) from public.eligible_cards) <> 134 then raise exception 'expected 134 eligible cards in total (54 + 80)'; end if;
end $$;

commit;
