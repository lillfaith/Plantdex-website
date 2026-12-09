-- ROLLBACK for prod-eligible-cards-expansion-80.sql. *** NOT APPLIED. *** Removes only the expansion ids; the 54 base cards stay.
-- Safe only while no player holds a discovery/learned/mastered/capture-receipt row for an expansion card: those rows reference the id
-- through CHECK constraints that call is_catalogue_herb(), and existing rows are never re-checked, but NEW inserts for these ids are refused
-- again. Nothing is deleted from any player table. If players already hold expansion progress, prefer leaving the ids and turning the app
-- flag/function mode off instead.
delete from public.eligible_cards where collection_id = 'collection-02-draft';
