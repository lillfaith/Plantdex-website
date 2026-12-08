# Restore final: report

Branch restore/final = restore/v1 (lane 1) + lane 2 squashed + v121/work merged. Code commit `9c9cf525`. TEST only: no migration, deploy or production touch.

## What was merged
- Lane 2 (restore/v1-b) squashed in, so the QA harness is not in history.
- v121/work merged over it. Conflicts: `scan/page.tsx` (kept v121's one-paragraph wording, no scout, one safety notice; restored gold title) and `globals.css` (kept both; the v121 corner Sign-in hide now keys on `main[data-l2='scan']`). `npm run sync:edge-shared` ran, no drift.
- requests.md: the CSS file is under the scan ownership glob (`src/components/scan/restore-lane2.css`), so no ownership.json change was needed. Duplicated gradient rules stay in that file until lane 1 moves them.

## Screens (screenshots in this folder, 390 and 320; 200% where marked in the filename)
Home new/returning, Collection empty/populated, Profile discovered/learned/mastered, Scan capture/review/consent/processing/result, celebration first (card, companion, rewards, continue) and later/heavy/field, card check idle/correct/wrong/fail/success (growth), mastery final form, Garden empty/populated, Explore, Seed Shelf, Journal, Player Profile, Field Board, expansion draft profile, collections bar, welcome intro.

## Fixes made in integration
- Scan camera tile is fully above the fold at 320x568 (the instruction pill becomes screen-reader-only on short screens); the title wraps at 200% text.
- Draft banner on expansion cards no longer sits under the account badge.
- Welcome intro key uses the same gold-to-pink primary.

## What animates (all one-shot, reduced-motion safe)
Celebration: card flip, sparkles, island rise, glow, companion pop, XP and bar count-up. Card check: answer pop, wrong shake, XP count-up, sprout to growing. Mastery: card rise, final-form grow. Garden: existing idle sprites and stage-grow only. Buttons: press scale. Existing haptics fire on capture, match, discovery turn and mastery.

## Verification
One `npm run verify` passed (lint, tsc, edge check, 3160 tests, build); `audit_sprites.py` ran after it, sequentially. MOCKED-BROWSER: v11-layout (no failures), camera-recovery, auth-return, v12 scan and celebration scripts. Nothing on a device: see blockers.md.
