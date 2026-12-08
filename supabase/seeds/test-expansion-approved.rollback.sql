-- TEST ONLY. Removes every collection-02-draft id again (existing discovery/sighting rows naming them are
-- untouched; they simply cannot be re-inserted). Restores the 54-id state of 0020.
delete from public.eligible_cards where collection_id = 'collection-02-draft';
