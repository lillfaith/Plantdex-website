# State Habitat Trails: data diff and review exceptions (TEST preview, not approved)

Source package: `PlantDex-State-Trails.zip` (build e5bf4051). Its `trails.json` is kept unchanged at `review-snapshot.json` as a **review snapshot only**; nothing reads it at runtime.
The app derives every trail from canonical inputs (`src/lib/state-trails.ts`): the state's CONFIRMED list (`species-states.json`) ∩ active cards (printed deck + approved expansion; held cards and digital Field Cards excluded) ∩ the card's habitat memberships (`species-regions.json`). `state-trails.test.ts` compares all 250 sets of the 47 data-backed states against the snapshot.

## Result of the comparison
- **47 states: 0 additions, 0 removals, 0 changed ids, 0 habitat changes, 0 held cards used** (235 stop sets identical). All 47 pass the fail-closed rule (5 stops, ≥2 distinct confirmed active cards each).
- **Georgia:** keeps its original working definition and saved progress (legacy, 31 confirmed plants across its stops). Its state directory lists 75 confirmed records before active filtering; the difference is not widened silently. The snapshot's Georgia row is informational only.
- **DC:** browsable, no trail (scope is the 50 states). "All states" is a browsing filter only.

## Review exceptions
1. **Alaska and Hawaii: disabled.** The species data in this build has no confirmed lists for them (`MISSING_STATE_DATA`). The snapshot's `provisional shortlist` rows (AK: 2/3/2/4/2 plants per stop; HI: 3/2/2/5/2) come from `sources.md` examples and are **not** promoted to confirmed. Genus-level examples (#18, #31, #37, #38, #41) would also need matcher and common-name review. Need: the complete confirmed AK/HI lists from the species-evidence pipeline.
2. Trails use general card habitats plus state occurrence: two separate facts. A trail claims no local sighting and no availability.
3. No owner decisions recorded (`ownerApproved: null` for every row). `review.csv` decisions stay separate and untouched.

## Status
Owner approved the 47 data-backed trails on 2026-12-15 and held Alaska and Hawaii. `NEXT_PUBLIC_STATE_TRAILS=on` is in `release/flags.production.env`; AK/HI stay disabled until confirmed lists exist.
