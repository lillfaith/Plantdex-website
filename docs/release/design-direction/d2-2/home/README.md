# D2.2 Returning Home (MOCKUP ONLY, not the app)

Twelve images in `png/`: six states x (390x844 with a 34px home-indicator inset, 320x568 with none), DPR 3, each
labelled "MOCKUP: design exploration, not the app". Source `src/*.html`, build `../tools/build_home.py`.

## The framework (identical on every state)
1. **Top line** (open canvas, 52px): logo, "Welcome back, name · Lv n", avatar = Profile. No hero strip.
2. **Centerpiece** (the only thing that changes): a real card, a real sprite at a real growth stage, a research
   objective or the player's achievements, lit by a stepped pool of light on the plum ground. No bench, no meadow band.
3. **One gold primary** directly under the centerpiece: the centerpiece's own next step. Never in a sticky bar on Home,
   so nothing persistent covers the page except the nav.
4. **Also waiting** (open canvas list, hairlines): every OTHER state that currently applies, in priority order, so
   nothing the rule demotes becomes unreachable. Max two rows; the rest is one tap deeper in Collection / Explore.
5. **Progress** (open canvas): level name, XP bar with the next Field Card as a gold diamond on the same bar (one XP
   track, as the app does today), cards found.

Surface tiers used: canvas for 1/4/5; tier 2 contextual surface for the "what's next" line attached to a card or
sprite;
tier 3 ornamental frame only round a card the player owns; tier 4 ivory only for the Field Research notebook page.

## Deterministic priority (which centerpiece wins)
Evaluated top to bottom on every Home render; first match wins.

| # | State | Condition (from existing records only) | Why here |
|---|---|---|---|
| 0 | New player | `discoveries` is empty | Exclusive: nothing else can apply. |
| 1 | Just after first discovery | a first-discovery celebration is pending in THIS session (session-scoped, like `garden-moments.ts`; never persisted, so a reload does not replay it) | A one-time moment; deferring it loses it. |
| 2 | Mastery available | some card is `learned`, not `mastered` | Closest to a finished card; one outdoor find completes it, and the flowering plant is the strongest reward the loop has. |
| 3 | Learning available | some card is `discovered`, not `learned` | Can be done right now, anywhere; feeds rule 2. |
| 4 | Active Field Research | an offered research task has a step not yet complete | Aggregates 2 and 3 across cards; shown when no single card is waiting. |
| 5 | Established collector | default | Achievements + the closest real next opportunities. |

Tie-break inside a state (which card): most recent `discoveries` timestamp, then lowest card number. The mastery and
learning centerpieces name that card; the rest appear in "Also waiting". This adds no state, counter or timer: every
condition is read from `discoveries / learned / mastered / research` as they exist today.

Owner question: rules 2 and 3 can be swapped if the owner prefers "something to do indoors now" over "closest to
finished". D2.1 suggested just-found > research > learning > mastery; D2.2 moves research below the per-card states
because a research step is usually advanced BY learning or mastering a card, so showing the card is the more concrete
instruction.

## Real vs fixture
Real (from the repo): card art and numbers, sprites and their three growth stages, XP values (Common discovery 100,
learning 50, mastery 100, seasonal research 500), level names and thresholds, Field Card thresholds and names (Witch
Hazel 5,500), achievement names and conditions, Summer research steps (discover 3 / learn 2 / master 1; 22 summer
cards), "Learn its card" / "Find it again" stage hints, mastery = learned + a saved sighting.
Fixture (dotted underline on every image): player name, level reached, XP totals, counts found, which cards are
held, step progress, the signature card choice. The deck total "45" is drawn from deck data, not hard-coded design.

## Not invented
No streaks, daily login rewards, timers, extra tasks or new rewards. The new-player objective is the existing
`first-find` achievement. The mastery button opens Scan; it does not grant mastery, and the copy says what does.
The collector state has no gold primary: its next step is "go outside", which is the Scan key already in the nav.
