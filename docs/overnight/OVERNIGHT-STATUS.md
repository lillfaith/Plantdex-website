# OVERNIGHT-STATUS

Branch: `coord/while-away-test` (private TEST; cut from `fix/native-welcome-launch` @ `db789688`). No PR, no merge, no deploy, production untouched.

## Milestone 1: While You Were Away, logic (done, locally committed)
- Rules: all 201 records validated by script (`scripts/while-away/extract_pilot_rules.py`, `rules.test.ts`): 201 records, 125 cards, 0 structural errors, all `draft_review`, every card id exists in the catalogue, none on a held card. One taxon disagreement recorded, inactive: `25-local_stage_start-flower_or_fruit` (catalogue and rule name different species). Only the 5 pilot rows are bundled (`src/lib/while-away/pilot-rules.json`).
- Brief vs data: Chicory's morning rule is `21-local_morning-flower`, not `bright_morning`.
- Code: `src/lib/while-away/{solar,rules,engine,store,session,flag,fixtures}.ts`, `src/components/while-away/WhileAwayPanel.tsx`, one mount line in `ReturningHome.tsx` (below the main objective card, so the primary action stays dominant).
- Tests: 48 passing (engine 22, store 12, rules/source guards 14). Covers ordering, 3-row cap, rotation with four species, reuse with <=3, sparse/empty, wrong stage, unowned, genus-only, pre-ownership events, missing/unsupported region, stale weather, TTL/sunrise/solar-noon expiry, 72 h lookback, both DST changes, reload, force-quit recovery (store level), short background not overwriting, refresh not consuming the interval, overlapping refresh (compare-and-set), ownership re-check.
- Solar times are real (local algorithm, no network): within 3 minutes of known Georgia values.

## Fixtures and what is NOT live
- Weather episodes and field-stage evidence are TEST fixtures (`fixtures.ts`), shown as "TEST fixture data". Live mode (`NEXT_PUBLIC_WHILE_AWAY=on`) renders nothing: no live weather or field-stage source exists.
- The 4-species rotation scenario uses cloned rain rules with neutral "TEST" wording (the real pilot's sunset and morning windows can never overlap).
- `stageForState` is only a mastery-to-drawing mapping: used for Garden display and as a tie-break, never as field evidence.
- "Verified owned card": the client cannot tell a camera-verified discovery from a self-declared one, so `discoveries` is the proxy.

## Ownership note
`ReturningHome.tsx` is coordinator-owned (this branch's role). The Garden pass touches `GardenView.tsx`, which the `ui` lane owns; it will go on a separate `ui/` branch cut from this one so the guard is respected.

## Still to do (in order)
1. Browser verification at 390 px (feature off vs fixture; reload; background/reopen; refresh rotation) and flag-off pixel diff.
2. Garden foliage (flag `NEXT_PUBLIC_GARDEN_FOLIAGE`) on `ui/garden-foliage-test`.
3. Next-action link on the discovery reward (flag-gated).

## Pending on a physical iPhone
- Force-quit then reopen: the same rows and timestamp. (Store-level test passes; iOS delivering `visibilitychange` before termination is unverified.)
