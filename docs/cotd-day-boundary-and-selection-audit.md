# Card of the Day: day boundary, selection audit and what was verified (TEST, 2026-12-15)

## What is verified, and how (be exact about the kind of evidence)
| Claim | Evidence | Kind |
|---|---|---|
| 0028 applied to TEST; `card_of_the_day` returns `xp_reward` 200 and `reward` 50; `claim_discovery` returns `xp_awarded` | `run-migration.yml` runs on TEST | real TEST database |
| 12 server-side rules (switch off pays nothing; replay pays once; new discovery pays both; a held plant and a MASTERED plant still pay; a second capture the same day pays nothing; a suspect session and another card pay nothing; a capture issued yesterday pays yesterday's day only; a client cannot write the ledger; Field Research rows untouched) | `supabase/seeds/check-cotd-0028.sql` (rolls back) | real TEST database, throwaway users |
| Real camera-to-reward path: capture session, the deployed `identify-plant` with its real provider, receipt, claim, 50 coins + 200 XP, replay and a second capture pay 0, fresh sign-in reads the same XP/level/coins/profile statistic, twice | `e2e/cotd.e2e.test.ts`, 7 tests, a dedicated pre-confirmed TEST account | real TEST backend and provider; the lens is replaced by a crop of the card's own art |
| A second account's IDENTICAL photograph is flagged as a duplicate and pays nothing (the held-plant account was paid only with a different photograph) | observed in the first e2e run | real TEST backend |
| The box states (pending, completed, celebrating, reduced motion, an older server) | browser run against the built bundle with the server answer MOCKED | browser, mocked server |
| Physical camera on a phone | NOT done | pending: physical device |

## A defect the real database caught
The first design recorded the 200 XP as a `research_completions` row. Migration 0027 retired Field Research with a trigger that silently drops every new row there, and the Field Board counts that table. The probe showed `xp_awarded: 200` with no row. The award is now derived from the coin ledger's `card_of_the_day` row (one per player per UTC day, written only by the server, in the same step as the coins). No new table; Field Research and the Field Board are untouched.

## UTC midnight or local midnight?
Today everything shares one boundary, 00:00 UTC: the pick (`cotd_pick(day)` from the UTC date), the ledger key (`ref` = the UTC day the CAPTURE was issued), the reset (`resets_at`) and the countdown (`resets_at - now`). The e2e asserts `resets_at` equals the next UTC midnight. 7 pm (Atlantic standard) or 8 pm (daylight) in Georgia is when the card changes, which can feel arbitrary.

Moving to local midnight is possible but the duplicate protection then depends on a day label the CLIENT influences:
- A per-player local day means two players see different "today" cards, so the pick table must be keyed (day, zone) or a shared pick must be re-interpreted per zone. Both complicate the write-once snapshot.
- If the client states its zone, a player can pay twice in 24 hours by changing it (or travelling and being believed). Safe versions: derive the zone server-side from a stored profile zone that may change at most once per 30 days, and still keep the ledger key unique per (user, UTC day) as a hard ceiling.
- Daylight-saving days are 23 or 25 hours long.

Recommendation: keep the server boundary at UTC and show the reset in the player's local time ("New card at 7:00 PM"). It removes the confusion with none of the new attack surface. Local midnight is a decision for after launch, with the zone stored on the account.

## Does the daily selection consider region and season? No.
`cotd_pick` takes every eligible non-Field card, sorts by id and picks `md5(day) mod n`. Nothing considers where the player is or what is in season. Simulated over 2026 (the same md5 rule, printed season from the card, regional lists from the app's own data):

| Pool | State | Pick is recorded as present in the state | Pick is in its printed season | Both |
|---|---|---|---|---|
| 45 printed (what production has) | Georgia | 78% | 28% | 22% |
| | Florida / California | 86% / 87% | 28% | 24% |
| | Washington / Maine | 98% / 96% | 28% | 27% |
| | Arizona | 80% | 28% | 22% |
| 125 (TEST, with expansion) | Georgia | 65% | 24% | 14% |
| | California | 82% | 24% | 20% |

The printed pool by printed season: 14 spring, 22 summer, 8 autumn, 1 winter. So from December to February the pick is almost never in season, and about one day in five a Georgia player is asked to find a plant not recorded in their state. The reward needs an in-app camera capture of a real plant, so such a pick is effectively unearnable that day. Printed seasons are broad hints, not phenology, so some of those days are still findable; this is a measure of fit, not a count of impossible days. Also: 11 repeats inside a 30-day window (random selection with replacement).

Options, smallest first (none implemented; this is the owner's call):
1. Keep one global pick, but choose it from cards whose printed season is the current season or the neighbouring one (winter falls back to the whole pool). One SQL change in `cotd_pick`.
2. Add "no repeat in the last 14 days".
3. A per-region pick, snapshot keyed (day, ecoregion), choosing from cards recorded in that region and in season. Fairest, but the card is no longer shared across players and needs the player's region on the server (a coarse state at most).
4. Offer a second, always-available pick (an "anywhere" card) so nobody is stranded.

## Production blockers (nothing here has touched production)
1. Migrations 0022 (coins, Card of the Day, claim_discovery), 0023, 0028 are not on production; the capture/receipt migrations the claim needs must be confirmed there first.
2. The payout switch (`set_coin_payouts`) is OFF on production and only the owner can turn it on. On TEST it is on.
3. `herbdex-action` and the client carry the new shared XP code; redeploy and the sync check.
4. The pick quality above (season and region) should be decided before payouts go live, because the reward is only earnable with a real photograph.
5. The cross-account duplicate-image check is what stands between a shared photo and the reward; the capture-enforcement switch and the client screen/print signal are advisory (see docs/release/integrity/report.md). Presence is still not proven.
6. Physical-device capture test.
