# D2.3 live-route audit (real build, mocked network, signed out)

Build: TEST export of `impl/d23-int` (TEST ref only, no production ref in any chunk). Chromium via Playwright, all network except 127.0.0.1 answered locally. Scripts: `scripts/qa/d23-audit.mjs`, `d23-routes.mjs`, `d23-scan-shot.mjs`. NOT TESTED on an iPhone.

## (a) Mounted on live routes
| Item | Result |
|---|---|
| Five-tab nav; Scan has its own aria-current state | PASS |
| Home first-time hero (dusk scenery, real Dandelion card, example tag, headline, scan/sign-in key) | PASS |
| Home returning/adaptive state changes with progress (see c) | PASS |
| Collection: `stage-*` treatment classes per card | PASS |
| Collection toolbar / filter sheet | NOT CHECKED in this pass (toolbar markup present; filter sheet not opened) - DEFERRABLE |
| Plant profile: ivory section, full trait names, glossary rows, enlarge dialog | PASS |
| Plant profile: 'Important safety information' (Elder, which carries a site caution) | PASS |
| Learning: 'Correct!' and 'Dandelion learned!' | PASS (answers found by retry; one attempt per question) |
| Explore hub: Atlas / Research / Seasons | PASS |
| Garden: backdrop + 'Your plants' list | PASS |
| Field Pass: passport + insignia images | PASS |
| Reveal with nav hidden | NOT TESTED live: only reachable from a signed-in in-app-camera confirm. In code `DiscoveryCelebration` sets `data-reveal-open` and `body:has([data-reveal-open])` hides the nav. DEFERRABLE (needs a real-device pass) |
| Scan result: 'Your photo' / 'The card' labels (mocked identifier) | PASS (collected card shows its art, uncollected a locked tile, so the reveal is not spoiled) |

Rows from the live check:

| Check | Result |
|---|---|
| learning: card-check button | PASS |
| learning: "Correct!" shown | PASS |
| learning: "<Plant> learned!" copy | PASS |
| explore: Atlas/Research/Seasons hub | PASS |
| garden: backdrop + Your plants | PASS |
| nav: Scan selected state | PASS |
| nav: Scan aria-current on /scan | PASS |
| profile (sambucus): Important safety information + SafetyNotice | PASS |
| profile: glossary rows ("What does X mean") | PASS |
| profile: enlarge dialog | PASS |
| profile: trait full names (no abbreviations) | PASS |
| profile: ivory section | PASS |
| field pass: passport + insignia | PASS |

## (b) Reachability (taps from Home, signed out, mastered local player)
| Route | Taps / path |
|---|---|
| / | (start) |
| /herbdex/ | / -> "Collection" |
| /scan/ | / -> "Scan" |
| /garden/ | / -> "Garden" |
| /learn/ | / -> "Explore" |
| /leaderboard/ | / -> "Field Board" |
| /account/ | / -> "Sign in" |
| /shop/ | / -> "See the deck" |
| /safety/ | / -> "Read full safety information →" |
| /privacy/ | / -> "Privacy" |
| /terms/ | / -> "Terms" |
| /returns/ | / -> "Returns" |
| /profile/ | / -> "Collection" | /herbdex/ -> "Open your field naturalist car" |
| /seed-shelf/ | / -> "Collection" | /herbdex/ -> "Open your Seed Shelf" |
| /journal/ | / -> "Collection" | /herbdex/ -> "Journal" |
| /seasons/ | / -> "Garden" | /garden/ -> "What's in season
Every card gr" |
| /learn/plants/ | / -> "Explore" | /learn/ -> "Plant library

Every plant, fi" |
| /learn/glossary/ | / -> "Explore" | /learn/ -> "Glossary

What the words mean." |
| /learn/preparations/ | / -> "Explore" | /learn/ -> "Preparations

How teas, tinctu" |
| /quests/ | / -> "Explore" | /learn/ -> "Quests

Challenges to take out" |
| /terms-of-sale/ | / -> "Terms" | /terms/ -> "terms of sale" |
| /shipping/ | / -> "Terms" | /terms/ -> "shipping" |

All 55/55 plant pages are reachable. Journal: Home > Collection > Journal. Seed Shelf: Collection > Open your Seed Shelf. Field Board: Home trophy/'Field Board' (1 tap). Account/sign-in: 1 tap; create/reset live on /account. Seasons: Garden > What's in season; Research: 1 tap. Safety, privacy, terms, returns, shop: footer/Home (1 tap). Settings / data export + delete live at the foot of /profile and render only when signed in: NOT TESTED (needs an account).

Routes with no inbound link from this crawl (expected unless noted):
- `/account/reset` - reached from the emailed link; fine.
- `/shop/thanks` - Stripe redirect target; fine.
- `/start` - printed QR target; fine.
- `/herbdex/<id>/challenge` - Boss Form pilot, flag OFF; fine.
- `/quests/habitats`, `/quests/habitats-preview` - not linked from the new Explore hub in this crawl (`/quests` is). DEFERRABLE: confirm intent (habitat pilot is flag-gated).

## (c) State consistency (seeded local player)
| State | Home | Collection class | Garden (glow / stage) | Field Pass (found, learned, mastered of 45) |
|---|---|---|---|---|
| nothing | first-time | stage-undiscovered | no-plant / ? | 0/450/450/45 |
| discovered | You found Dandelion | stage-discovered | violet / sprout | 1/450/450/45 |
| learned | Master Dandelion | stage-learned | pink / growing | 1/451/450/45 |
| mastered | Summer Field Research | stage-mastered | gold / ? | 1/451/451/45 |

Each step agrees: Home headline moves 'You found' > 'Master' > research; Collection class, Garden stage (violet/sprout, pink/growing, gold/flowering) and Field Pass counts (1/0/0, 1/1/0, 1/1/1) all move together.

## Deviations
LAUNCH BLOCKER: none found.

DEFERRABLE COSMETIC:
- First-time Home: hero is square-cornered above a rounded dark panel (mockup is flush).
- Plant profile trait list: some traits have an icon, some do not (alignment varies).
- Collection filter sheet and reveal not exercised live (above).
- `/quests/habitats*` have no inbound link from Explore.

Fixed during this pass: stat row clipped 9px at 320 (label column now narrower below 380px); double frame (parchment inside ivory) removed; first-time copy on a dark ground (it had inherited lavender-ground brown).
