# UI lane 3 report: `ui/first-find-3` (from `preview/first-find-2` 16fd41be)

Design pass on the first-find screens only. `preview/first-find` (8582e6b3) untouched. TEST only: no production, migrations, policies, deploys, dispatches, merges, secrets or paid calls. Every provider/Supabase call in the previews is a Playwright route mock.

## Delivered
1. **Contract** `docs/release/first-find/design-contract.md` (pushed first): surfaces, the button and notice variants, type scale, layout helpers, and a per-screen markup expectation for the scan/coordinator lanes, including the `ScanOutcomeKind` -> notice tone map.
2. **Tokens/classes** (`globals.css`, "FIRST-FIND DESIGN SYSTEM"): `ff-ground`, `ff-ground--stage`, `ff-reveal`, `ff-paper` (cream), `ff-lilac`; `ff-btn` + `--primary|--secondary|--tertiary|--destructive|--reward` + disabled/locked; `ff-notice--info|warn|error|earned|quiet`; `ff-title|h2|cardname|label|body|meta|critical|eyebrow` (13px floor); `ff-actionbar` (clears the fixed nav + safe area), `ff-plinth`, `ff-photo`, `ff-steps`, `ff-progress`, `ff-rise`. No new palette entries: every colour is a mix of deck tokens. Measured contrast of each text/ground pair: 8.1-16.5:1.
3. **Home, first-time** (`components/herbdex/FirstTimeHome.tsx`, `app/page.tsx`): one deep-plum welcome card, "Find your first plant", one sentence, the Dandelion character on a lit plinth beside the real Dandelion card art captioned "Example", the First Find badge and Amber Ring, ONE gold key (`firstQuestActions`: "Find my first plant", or "Sign in to collect" + "Identify only" when signed out), requirements in a cream `<details>`, "Browse the cards" and the deck CTA below. Gate holds the returning hero invisible until hydration so it never flashes; `<noscript>` restores it.
4. **Scan page is now plum** (CSS only, no scan/coordinator file touched): lavender token flip reversed on `main[data-shade=scan]`, `--lav-*` surfaces repointed to plum, `.panel`/camera panel become `ff-ground`, consent becomes cream paper, safety asides become gold-edged plum notices, `data-scan-outcome` picks up the notice tones, footer stays plum. Fixed two unreadable items found on the way (consent heading was transparent gold-plate on cream; "Fill the frame" pink was dim).
5. **Payoff** (`DiscoveryCelebration`, ui-owned): body is `ff-celebrate`, the hosting dialog becomes the reveal surface (gilt edge, single glow). The sticky destination bar now leads with **`See <Plant> grow` as the gold `ff-btn--reward`** and `Scan another` beneath it; "Open its card"/"Learn this card" demoted to secondary, dismiss to tertiary, so only one gold key exists. Reward rows use `ff-notice--earned`. Removed the "Your first quest 1 of 1" line (duplicated the First Find achievement row directly above it). Visible without scrolling after settle at 390x844 and 320x568 (see `reveal-390`, `reveal-320`).
6. **Previews**: `docs/release/first-find/design-pass/{before,after}/*.png` + `contact-sheet.png`, 390x844 DPR2, reduced motion, signed-in via a mocked session, Chrome fake camera. Harness for the reveal: `design-pass/harness/page.tsx` (copied into `src/app/ff-preview/` only while capturing; never committed there).

## Not done / for other lanes (copy audit)
- **Diagnostics in player UI**: `ScanPanel.tsx:636-637` prints "Camera preview (test). ..." under the camera (coordinator file). Move to a `data-*` attribute.
- Consent block renders on the page before any photo exists, and repeats where photos go ("Review where your photos are sent, above"). Suggest showing it only in the review step (scan lane).
- Result screen lacks the player's photo beside the name and leads with the scientific name; contract asks for `ff-photo` + `ff-cardname` common name + one uncertainty notice + one action (scan lane). "Take a photo" tile and photo slots are still pale lavender tiles (selective lavender; fine) and the step row "Scan Review Confirm Reveal Collect" duplicates `ff-steps` intent.
- **Refusal** state not captured: reaching it needs a real confirm through `claim_discovery`; the mocked confirm path did not resolve to the reveal in dev. Styling is covered by `[data-scan-outcome='refused']` (error tone).
- Garden redesign, nav colour (still lavender on the plum scan page), World: next pass, per brief.
- Reveal preview's mini patch reads "0 of 45 planted" because the harness has no stored discovery (fixture artefact, not a bug).
- Browser contrast suite: not present in this repo snapshot; contrast computed per token pair instead (above).

## Verify
See bottom of this file once `npm run verify` completes.

### Verify result
lint 0 errors; vitest 187 files / 3029 tests pass; `check:edge` passes; typecheck and `next build` fail only on the missing `@capacitor/*` modules in this worktree (pre-existing, same as ui/first-find; no touched file involved). Note for CSS authors: two guard tests slice `globals.css` from a marker to EOF, so the `ff-*` block sits before `.refusal-host`, and contains no `filter`/`blur`.
