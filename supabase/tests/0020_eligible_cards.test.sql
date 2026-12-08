-- 0020: is_catalogue_herb reads public.eligible_cards. Local PG only (harness + 0013-style function present).
\set ON_ERROR_STOP on
do $$
begin
  if not public.is_catalogue_herb('taraxacum-officinale') then raise exception 'FAIL seeded card rejected'; end if;
  if not public.is_catalogue_herb('callicarpa-americana') then raise exception 'FAIL field card rejected'; end if;
  if public.is_catalogue_herb('cornus-florida') then raise exception 'FAIL expansion card eligible before its seed'; end if;
  if public.is_catalogue_herb('not-a-plant') then raise exception 'FAIL invented id accepted'; end if;
  insert into public.eligible_cards (card_id, collection_id) values ('cornus-florida', 'collection-02-draft');
  if not public.is_catalogue_herb('cornus-florida') then raise exception 'FAIL seeded expansion id not eligible'; end if;
  raise notice 'ok    eligibility follows the table; seed adds, nothing else changes';
end $$;
