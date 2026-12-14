# Field Card access, and the retirement of Field Research scoring

Owner decisions of 2026-12-14. The Field Research screen (`/herbdex/research`) no longer exists; this
records where a player sees their next Field Card now, and what stopped paying.

## Is anything claimed?

No. A Field Card unlocks by itself: `slotsUnlockedAt(xp)` is derived from XP, `HerbdexProvider` writes the
crossing down (`recordUnlocks`, a ratchet that never takes a card back), and `resolveUnlocked` is derived
union recorded. There is no claim button and no server table. XP comes from discoveries, learning and mastery.

## Where a player sees it

| Path | What they see | Where to tap |
| --- | --- | --- |
| Collection header level bar | Diamond markers for Field Card thresholds inside the current level band, plus "N XP to next Field Card" (`progressionSubtext`) | Collection tab |
| Collection header, line under it (new) | "Field Cards 2 / 9 · next: Field Card 3, 450 XP to go · See them" | "See them" jumps to the Field Cards section |
| Collection header, unlock notice (new) | "New Field Card unlocked", the card (link) or "Field Card N" when the artwork is not drawn, "Earned with XP... nothing to claim" | "See Field Cards", the card name, or "Dismiss" |
| Collection, Field Cards section | One tile per slot: earned tiles show the face, locked ones "N XP to unlock" (unnamed) | Tile opens the card page |
| Discovery celebration | Announces a crossing caused by that discovery, then drains `justUnlocked` so it is not said twice | Continue |
| Profile, Field Cards strip | Count and chips of cards held, "Earned with XP, not found outdoors" | Chip opens the card |
| Card page | Earned: full view with a "Field Card, not yet found" banner. Below threshold: `LockedFieldCard` says what opens it | Collection tile |
| Notifications | `notifications/content.ts` only mentions a Field Card that is already unlocked | n/a |

## The gap that was there, and the fix

The only announcement of a crossing was the discovery celebration. XP also rises from learning a card, from
mastery, and from an account syncing, and those crossings were recorded silently: the card was held and
nothing said so. `FieldCardUnlockNotice` (Collection header) now reads the existing session-scoped
`justUnlocked` state, shows it once, and `consumeJustUnlocked` clears it on dismiss or on following the
link. It writes nothing and awards nothing. `FieldCardNextLine` adds the held count, the next slot's number
and the XP remaining. Locked cards stay unnamed ("Field Card N"), as the locked tiles already are.

Remaining, not changed: nothing explains XP to a player at zero beyond the existing one-line hint.

## Retiring Field Research scoring

`RESEARCH_RETIRED = true` (`src/lib/research.ts`).

- `reconcileResearch` returns the same state object, no completions and no XP. This is the shared reducer,
  so it holds in the browser, signed out, and in `herbdex-action` once that function is redeployed.
- `herbdex-action` also stops recording daily offers.
- Migration `0027_research_retired.sql` adds a `BEFORE INSERT` trigger on `research_completions` that skips
  every new row (returns null, never raises, so an older function degrades to "nothing recorded" and does not
  fail the mastery write beside it). Clients already had no insert policy (0013), so the only writers were
  the function and `complete_daily_research`; both are covered.
- The Field Board SQL and `leaderboard.ts` constants are unchanged: points are still 100 per row, and rows
  already written still count. Species found still pays 50 and journal entries still pay 0.
- Nothing is revoked or rescored. Recorded completions keep their XP (summed from `state.research`), their
  board points, and the achievements and titles they unlocked. Those achievements keep their ids; their
  descriptions now say they were earned in an earlier season and are no longer awarded.

## Owner actions

1. Redeploy the `herbdex-action` edge function (it bundles the regenerated `_shared/herbdex`). Until then
   a stale deployment can still compute a completion, but migration 0027 means no row is stored.
2. Apply `supabase/migrations/0027_research_retired.sql` (not applied by this branch).
3. To re-open research later: drop the trigger, set `RESEARCH_RETIRED = false`, `npm run sync:edge-shared`
   and redeploy.

## Copy changed

Field Board page description and scoring rule, the "challenges" stat label ("earlier challenges"), the
welcome Field Board scene, the Field Researcher family of achievements and titles, and three data-category
sentences in `/privacy`. `/terms` still says the "research system" is not behind a paywall; it is a general
statement and was left alone.
