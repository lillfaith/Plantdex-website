# Coin reward proposals (NOT IMPLEMENTED)

Coins are a separate currency: not XP, not Field Board points, no real-world value, no shop yet. Only the Card of the Day pays today. Proposals for the owner to choose from; each would be one new `reason` value in `coin_ledger`'s check, a server-side award with an idempotent `ref`, and no client write path.

| Activity | Suggested | ref (idempotency) | Note |
|---|---|---|---|
| Card of the Day (built) | 50 | UTC day | Camera capture of the day's card |
| First discovery of a card | 10 | herb id | Already once per card by primary key |
| Mastering a card | 25 | herb id | Server already recomputes mastery |
| Completing a daily Field Research task | 5 | task id + day | Server already records completions |
| Completing a standing Field Research challenge | 50 | task id | Once ever |
| Earning an achievement | 15 | achievement id | Retroactive unlocks would need a no-backfill rule |
| Seven distinct days with a camera find | 40 | ISO week | Needs a sighting-day count server side |
| Boss Trial passed | 60 | herb id | Boss Forms are flagged off |

Rules to keep: no clock-driven or idle earning, no streak penalties, no purchase of coins, nothing awarded for imports or identify-only scans.
