-- PROPOSED, NOT APPLIED. TEST PROJECT ONLY, after owner review.
-- First-scan agreement: server copy of {version, acceptedAt}. `profiles` is the one table with an
-- owner-scoped update policy (using + with check on auth.uid()), so two nullable columns need no new
-- policy and no new update-policy table. Numbers nothing is derived from.
alter table public.profiles add column if not exists agreement_version integer check (agreement_version is null or agreement_version >= 1);
alter table public.profiles add column if not exists agreement_accepted_at timestamptz;
-- Follow-ups when applied: add both to profile-schema.test.ts's column list, to the remote profile
-- adapter, to the account export and to nothing else (deletion cascades with the row).
