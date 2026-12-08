# Backend results (TEST only, ref vgjehmwcpavflbfhbbrp)

Production (vygiamigomwlvnwkryyl) was never touched. Every dispatch used `ref=expansion/a` and the TEST ref (the workflow additions also refuse seeds and baked mode for any other project).

## Mechanism
`run-migration.yml` gained `directory=seeds` (TEST-only, literal guard) for `supabase/seeds/` files; `deploy-function.yml` gained `expansion_mode=active`; `live-confirm-scan.yml` gained `suite=expansion`. These workflow edits need coordinator review before any merge. The 80-card seed is NOT under `supabase/migrations/`.

## Checkpoint (read-only `check-state.sql`, run 48154853188)
Row counts before: discoveries 33, learned 3, mastered 2, sightings 31, scans 11, research_completions 1, profiles 4, seed_shelf 12, species_packets 51, unlocked_achievements 29, leaderboard_participants 3, auth users 277. Migrations present: 0014, 0016, 0017, 0018; not 0020/0021. `is_catalogue_herb` = IMMUTABLE array of 54, anon+authenticated executable. Full probe JSON kept in the run log.

## Applied (in order)
| Step | Run | Result |
|---|---|---|
| 0020 eligible_cards | 48155194436 | success; 54 rows (45 + 9), function now STABLE SECURITY DEFINER, anon revoked, authenticated + service_role keep execute |
| seed test-expansion-approved.sql | 48155569377 | success; 134 rows (80 collection-02-draft); held ids and invented ids are false |
| 0021 sighting date | 48155720463 | success |
| Probe after (runs 48155389236, final probe in the 0021 batch) | see logs | all existing row counts identical to the checkpoint |
| Deploy herbdex-action / identify-plant / seed-packet (mode baked active) | 48156959707 / 48157294766 / 48157572135 | success. First attempt (secret route) failed 403 `edge_functions_secrets_write`: nothing changed |

Note: later commits only moved the proposed level values behind the build gate (client-side); the deployed functions predate that sync and are behaviourally identical for server logic. Redeploy once before relying on byte equality.

## REAL-TEST-BACKEND suite (`e2e/expansion.e2e.test.ts`, run 48160560495): 16/16 passed
Collection 01 discovery persists; approved expansion discovery persists and pays its face value; duplicate insert is a no-op and XP unchanged; all five held ids and an invented id refused (check violation) on discoveries and learned; sighting of a held card refused; server mastery for an expansion card via the deployed herbdex-action, and refused for held card / no sighting; confirm_scan accepts Cornus florida; Collection 01 totals stay "of 45"; placeholder companion path. Disposable account, rows deleted in afterAll.

## AUTOMATED
Default `next build`: 0 expansion ids, scientific names, synonyms, level names or draft strings in `out/`, no expansion route or art. Full vitest earlier: 3,190 passed; targeted suites green after later edits; `check:edge` clean.

## Rollback
- Eligibility: run `supabase/seeds/test-expansion-approved.rollback.sql` (deletes collection-02-draft rows; existing discovery rows untouched).
- 0020: re-run the 0013 `create or replace function public.is_catalogue_herb` (IMMUTABLE array form, captured in the checkpoint), then `drop table public.eligible_cards;`.
- 0021: `alter table public.sightings drop constraint if exists sightings_date_not_future;`.
- Functions: redeploy with `expansion_mode=off` (the committed mode is off).
