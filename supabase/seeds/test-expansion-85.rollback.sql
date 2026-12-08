-- TEST ONLY. Removes the draft expansion ids again (existing rows naming them are untouched).
delete from public.eligible_cards where collection_id = 'collection-02-draft';
