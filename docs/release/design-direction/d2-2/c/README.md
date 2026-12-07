# D2.2 branch C: Garden, Discovery reveal, Explore (MOCKUPS ONLY)

Every PNG here is rendered from static HTML in `src/` and labelled "MOCKUP: design exploration, not the app". No app
code, no build, no deploy; production and frozen builds untouched; no secrets. Built on `../d22-system.css` (surface
tiers, nav selected state, focus, clearance formula). Screens are 390x844 and `-320` = 320x568, DPR3.

Start with `png/contact-sheet-c.png`.

| Area | Final images (`png/`) | Before/after |
|---|---|---|
| Garden scale decision | `garden-sprite-scale-comparison.png` | |
| Garden | `garden-empty`, `garden-sprout` (discovered), `garden-learned`, `garden-learned-mastery-sheet` (+ `-320`) | `garden-compare-d2-d21.png` |
| Reveal | `reveal`, `reveal-320`, `reveal-f1..f5`, `reveal-reduced-motion`, `reveal-storyboard` | `reveal-compare-d2-d21.png` |
| Explore | `explore`, `explore-320`, `explore-full-scroll` (+ `-320`) | `explore-compare-d21.png` |

Rebuild: `cd tools && python3 env/garden22.py && python3 env/reveal22.py && python3 env/habitats22.py && python3 build_scale.py && python3 build_garden.py && python3 build_reveal.py && python3 build_explore.py && python3 build_compare.py && python3 contrast.py`.

## Decisions

### Garden (§5)
1. **Sprite scale +33%.** `garden-sprite-scale-comparison.png` renders the real Dandelion stills at +25 / +33 / +40%.
   At DPR3 only +33% (4 CSS px per art px) gives every art pixel a whole number of device pixels (12; also 8 at DPR2,
   4 at DPR1). +25% (11.25) and +40% (12.6) alternate 11/12 and 12/13 px columns, so outlines wobble and an animated
   face shimmers. The world stays at 3 CSS px per art px.
2. **Flat beds, two states.** `tools/env/garden22.py` replaces E's raised tub (3-px wall, plum outline all round) with a
   soil patch cut into the lawn: 1-px lip, no wall. EMPTY = pale raked soil. OCCUPIED (a verified discovery) = dark
   tilled soil, mulch ring, grounded contact shadow and an ivory stake with the card number. Seed packets never appear
   in the Garden; the empty state says they stay on the Seed Shelf. So empty space / seed packet / verified discovery
   stay three different things.
3. **Selection is light, not a box.** The selected bed's surrounding lawn moves one step up its own palette ramp (a
   lantern pool, hard bands, the same technique now used for the lamp, replacing E's checker-dither pool), plus a gold
   pixel marker over the plant. Other plants keep full colour and size.
4. **Title in the sky** (no panel). At 320 the sky is cropped, so the title sits on a stepped night band, the same
   bands used where the scene meets the action area.
5. **Actions state what is real.** Discovered: "Next: read its card and pass a short card check" + **Learn Dandelion**
   (`nextStepFor('discovered')`). Learned: "To master it: find it again outdoors and photograph it with Scan" +
   **Master Dandelion ^**, which opens `garden-learned-mastery-sheet`: Found outdoors (done), Learned its card (done),
   Find it again outdoors (to do), from `qualifiesForMastery` (discovered + learned + `SIGHTINGS_FOR_MASTERY` = 1 later
   sighting). The sheet's action is **Open Scan**; nothing in it grants mastery. "Mastery is recorded once and kept"
   is `mastery.ts`'s recorded-not-recomputed rule. Stage track = diamond shape (filled/hollow) + word + colour.
6. Plant stages are `garden.ts`'s 1:1 map (discovered=sprout, learned=growing, mastered=flowering). No timers, no
   watering, no new mechanics; the unused beds imply nothing about capacity beyond the template's six slots (still an
   open owner question from D2.1).

### Discovery reveal (§6)
1. **D2's cinema, rebuilt without D2.1's noise.** `tools/env/reveal22.py`: a two-step night vignette centred on the
   card, one shaft of light in two solid bands, sparse stars, a low meadow horizon. No dither field, no wooden mound,
   no bordered reward plate.
2. **Card 250 px wide** (D2.1: 150) and centred; it is the only framed object. Name in the display serif under it,
   scientific name in italic. The companion (the real sprout still: a new find IS a sprout in the Garden) stands on the
   horizon beside the name at 5 CSS px per art px (integer, crisp), never on the card.
3. **Temporary, distraction-free:** no persistent nav. Skip (top right) while it plays, Close afterwards; Escape does
   the same. Actions: **View in garden** (primary) and **Scan again** side by side.
4. **Rewards are what the commit returned.** Card #01 added; +100 XP (Dandelion's printed `xp`, credited by
   `applyDiscovery` only when the discovery is new); sprout planted; "Achievement: First Find" only if this is the
   player's first discovery (marked `if first`). The reveal plays only after a successful commit; a repeat or failed
   commit shows no reveal, so nothing can be awarded twice.
5. **Storyboard** on the existing beats 0 / 180 / 550 / 900 / 1200 ms; reduced motion = one 150 ms cross-fade to the
   identical final frame. The D2 and D2.1 storyboards are marked superseded on the sheet itself.
6. 320x568: all four reward rows and both actions visible without scrolling (measured in the render).

### Explore (§9)
1. **Full-bleed panoramas**, no frames, each stepping into the page through hard-edged bands. Crops are 50 of 84 art
   rows (150 CSS px, was 252), chosen per habitat so the landmark stays: canopy and trunks, coneflowers, willows and
   cattails, road and pole, arch and picket fence.
2. **Counts say what they count, from repo data:** "14 of 16 Meadow cards are recorded in Georgia" = printed cards whose
   habitat class includes Meadow (`habitat.ts`) that are confirmed or likely in Georgia (`region-species.ts`,
   `isFindable`). Values at commit 660c17c4: Woodland 11/19, Meadow 14/16, Wetland 3/6, Wayside 26/29, Garden 15/16;
   statewide 35 of 45, unique species (never the sum of the habitats). The player's share is a separate gold line,
   a fixture. Statewide wording sits above the list: "Statewide records, not what grows near you."
3. No progress bars; underline tabs for Atlas / Research / Learn (kept).
4. **Richer art, one targeted fix:** `tools/env/habitats22.py` redraws only Woodland's light shafts and floor pools as
   solid one-step relights instead of ordered dither (E's own self-critique: screen-door haze at large size). Each band
   also gets two of E's flora sprites at its foot, breaking the rectangle's bottom edge.
5. "Garden" habitat keeps the line "real yards, not your Garden tab" (the rename is still an owner question).

## Fixtures vs production data
| Value | Kind |
|---|---|
| Dandelion card art, number 1, name, *Taraxacum officinale*, xp 100, sprites and their stages | production assets/data (`public/cards`, `herbs.json`, `sprites.json`) |
| Habitat counts and the 35 of 45 | derived from repo data at 660c17c4 (method above) |
| Which plants are in the Garden (Dandelion, Broad Leaf Plantain #14, Yarrow #33), their stages, "3 plants growing" | FIXTURE |
| Collected counts on Explore (1, 2, 0, 4, 3; 5 statewide), "12 Oct" | FIXTURE (dotted underline) |
| "First Find" row | real achievement, shown only if first discovery (marked `if first`) |
Environment art: E's kit (production-candidate) plus this branch's `assets/garden22-*`, `reveal22-bg*`,
`habitat-woodland-22*`, all generated by `tools/env/` with E's palette and conventions.

## Accessibility
- Contrast of text over scenery is measured per pixel (`contrast-over-scenery.md`): Garden title p5 14.4, count line
  11.3; reveal name p5 10.3, scientific name p5 7.1 (raised to lavender-200 after the first run measured p5 4.8);
  habitat names p5 9.1 (390) / 13.0 (320). Single-pixel minima come from stars and the moon under a glyph and from
  anti-aliased box edges (the stake's 2.54 p5 is its own 1-px border rows; text on ivory is 14.6).
- Solid-ground pairs inherit d22-system ratios (ivory/lav-100 on plum-950, ink on gold, gold-300 on plum-950).
- Plants are buttons labelled "Dandelion, Learned" with `aria-pressed`; the marker and stakes are `aria-hidden`.
  Stage = shape + word + colour. Mastery sheet is `role=dialog aria-modal`, focus starts on its title, Not now closes.
- Reveal: focus to the name heading; reward list announced once (polite); Skip/Close/Escape; reduced motion as above.
- Bottom clearance (d22 formula): Explore's last band ends 30 px above the nav top (14 Scan rise + 16), measured in
  `explore-full-scroll*` at both widths. Garden's action area includes `bar-pad + scan-rise`, so the key never covers
  the button.
- Hit targets: buttons 52 px, Open card / tabs / Close 44 px. Underline tabs carry `aria-current`.

## Honest self-critique (from the renders)
1. Sprites now sit on a 4-px grid over a 3-px world. It reads as "characters in a set" and the crispness is real, but
   a pixel purist will see two densities side by side; the alternative (redraw the kit at 4 px) is an artist job.
2. Garden at 320: the scene above the action area is about 270 px tall, so only the selected bed's row shows; the
   camera follows the selection, which works for one plant and is untested for a busy garden.
3. The card-number stakes are 11 px text; they are flavour (the button label carries the name), but small.
4. The reveal companion is a sprout, the truthful stage, and sprouts are the least characterful sprite. Showing the
   flowering sprite would be prettier and untrue.
5. The reveal shaft is built from wide solid bands and looks stepped near the top; a hand-painted shaft would be softer.
6. Explore density did not improve: 2.1 habitats per 390 screen (measured), about the same as D2.1's 2.2 inset plates,
   because the art is now full width. At 320 only one habitat is above the fold. Meadow is still busy; only Woodland
   was redrawn; the far-band boundary dither in Woodland remains. Real richness is still E's P1 artist brief.
7. Garden habitat vs Garden tab naming remains confusing.

## Not tested on real hardware (separate from these mockup measurements)
Safe-area insets and the Scan-key overlap on real iOS/Android; image-rendering crispness of 4 and 5 CSS px sprites at
DPR 2.625/2.75 Android devices; Dynamic Type / 200% text in the Garden action area and reveal; VoiceOver/TalkBack
order through scene buttons; reveal timing on low-end devices; the mastery sheet with the keyboard; scroll position of
the Garden "camera" on selection change.

## Retained / revised / deferred
- Retained from D2.1: S-curve garden composition, fence, path, signpost, lamp, vegetation; state-specific primary
  actions; full-width Explore choice; Atlas/Research/Learn; statewide wording; reveal beats.
- Revised: sprite scale, bed art, selection, title placement, mastery wording + sheet, reveal backdrop/scale/nav,
  Explore counts/crops/frames, Woodland shafts, lamp pool.
- Deferred: capacity of six beds, habitat rename, artist redraw of habitats and garden backdrop, a 4-px environment kit.
