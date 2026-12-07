# D2 screens 1: nav/component system, Home, Garden, Explore, Discovery reveal (mockups only)

All PNGs are labelled "MOCKUP: design exploration, not the app". 390x844 DPR3; 320x568 DPR3 where marked `-320` (Home new/returning, Garden empty/with Dandelion, Reveal). Sample data uses `[actual value]` placeholders; no invented numbers. HTML in `src/`, build scripts in `tools/` (`build_system.py`, `build_rest.py`, `build_garden.py`, `build_story.py`, `build_map.py`; `d2lib.py` helpers). No app code.

| File | What |
|---|---|
| `png/d2-system-sheet.png` | Nav + component system (nav 390/320, header avatar, sticky action bar over nav with home-indicator inset, keyboard-open state, buttons, type, spacing, terminology) |
| `png/destination-mapping.png`, `system/d2-system.md` | Updated destination mapping, taps-to-reach, future World note |
| `png/home-new(.-320)`, `home-returning(-320)` | Home |
| `png/garden-empty(-320)`, `garden-dandelion(-320)` | Garden |
| `png/explore.png` | Explore, Atlas segment |
| `png/reveal(-320).png`, `reveal-f1..f7`, `reveal-storyboard.png` | Discovery reveal, 7-frame storyboard (0/180/350/550/700/900/1200 ms), reduced-motion alternative, Skip |
| `png/contact-sheet.png` | All screens |
System: `system/d2-system.css` + `d2-system.md` (pushed first for S2).

## What changed vs D (and why)
- **Nav**: seven-label risk gone; five tabs, Profile is an always-present 44px avatar (player's sprite) in the header, Scan is a 52px gold key raised 22px (moderate; D's 60px signpost read as a prop). Flat 9px glyphs from d-botanical-adventure replace D's chunky tab plates.
- **Home**: card, sprite and background share one ground line, one light (upper-left) and one flat plum shadow; hero is E's 5-layer scenery rather than banded gradient stripes. Returning view shows real objectives only (level progress, today's Field Research, last find) with `[actual value]`.
- **Garden**: E's garden kit scene (beds, path, fence, trees, lamp, sign) instead of floating soil ovals on a flat field; one real sprite state (Dandelion "growing" = learned). Stage words: sprout = found, growing = learned, flowering = mastered. No timers, watering or invented mechanics.
- **Explore**: a deliberate vertical atlas of five habitat plates (ivory name/progress strip under each picture, progress bar prominent) replaces the dashed trail and staggered rectangles. "Garden habitat" is tagged and footnoted as a real-world place, distinct from the player's Garden tab. "Plants recorded in Georgia. Statewide records, not what is near you." kept.
- **Reveal**: card is the focal point on a lit stage; one summary panel listing only committed results; primary "View in garden", secondary "Scan another"; Skip top-right.

## D vs D2 critique (honest)
D2 is clearly better organised than D and the Garden and Home are the biggest visual step; Explore and Reveal are only partly improved because they still depend on placeholder art. D2 still reads as pixel-art-indie more than the brief's rich "botanical adventure" in Home and Reveal; the Garden is the one screen that approaches it.

**Remaining weaknesses (explicit)**
1. Home hero scenery is E's layers plus my flat PLACEHOLDER ground tile; ground reads empty below the card. Needs E's meadow ground and a real card pedestal/light.
2. Sprites are authored at 46x32 art px and are large against E's 50x35 beds: the Dandelion nearly fills its bed. Needs E to size beds for sprites or provide a smaller portrait pose.
3. Explore habitat art is the old 60x46 PLACEHOLDER (Wayside is flat, Meadow thin), cropped to 3:1; richer E habitats are not in yet. Only 3.5 plates fit above the fold.
4. Reveal stage art is the old D `reveal-stage.png` with CSS conic rays; the bottom band looks like a leftover; no E celebration art yet. The sprite overlaps the card corner (intentional "stepping out" but unrefined).
5. Garden empty state: E's beds look like six slots, which implies capacity. Owner question below.
6. Text over scenery (Home paragraph, Garden intro) relies on a plum scrim; contrast over the lightest scenery pixels was NOT measured per pixel. Only plates are measured.
7. 320px: Home new drops the intro paragraph and the "get its card and a garden seedling" line to fit; Home returning shows two rows not three; Garden empty drops the stage-legend plate. These need an owner decision on what may be cut on small phones.
8. Avatar uses the Dandelion sprite regardless of player's chosen avatar (sample).
9. Scan key glyph is the 9px pixel scan at 3x on gold; scale-up is crisp but small in the key.

**Accessibility, computed contrast (WCAG)**
| Pair | Colours | Ratio |
|---|---|---|
| Nav label lilac on plum-900 | #e6d3fa on #21113d | 12.43 pass |
| Nav active gold on plum-900 | #ffd54a on #21113d | 12.27 pass |
| Primary button ink on gold | #2a1450 on #f2c75c | 9.97 pass |
| Secondary ink on lavender | #2a1450 on #e6d3fa | 11.46 pass |
| Disabled text on plum-700 | #d9ccf0 on #42296f | 7.79 pass |
| Destructive ink on pink | #2a1450 on #f280b4 | 6.48 pass |
| Caption lilac on plum-800 plate | #e6d3fa on #2e1a52 | 10.87 pass |
| Body cream on scrim plate | #f6ebfd on #170d2b | 16.14 pass |
| Habitat name ink on ivory | #2a1450 on #fbf4e4 | 14.58 pass |
| Habitat count ink-2 on ivory | #54417a on #fbf4e4 | 7.94 pass |
| Gold label on dark plate | #ffd54a on #170d2b | 13.17 pass |
Targets: tabs 78x64 (390) / 64x64 (320), avatar 44, buttons 44-52, Skip 44. Min text 12px (tab labels, mock label); body 16. State is never colour alone (diamonds + words). Focus ring 3px white. Reduced motion: single cross-fade to identical final state.

**Assets: PRODUCTION vs PLACEHOLDER**
- Production-grade (from the app/deck): card art, real sprites (stills, sprout/growing), logo, Fraunces/Outfit fonts.
- E's art (design assets, landed): 5 scenery layers, garden kit beds/objects/tiles, garden-scene (used with sprites removed by re-laying beds; `tools/patch_garden.py`).
- PLACEHOLDER: `assets/ph-meadow-ground.png` (Home ground), `assets/ph-garden-ground.png`/`ph-garden-scene.png` (unused after E's kit), old hab-*.png (Explore), old reveal-stage.png, 9px glyph set (usable, could be polished 11px).

## Owner questions
1. Garden empty state: show six unmarked beds (implies capacity) or one bed only?
2. Rename the real-world habitat "Garden" to "Yards and gardens" to remove the clash with the Garden tab?
3. Avatar in header on every screen acceptable (Profile reached by avatar, not a tab)?
4. What may be cut at 320 (see weakness 7)?
5. Reveal: is "Garden: sprout planted" the correct committed-reward wording?
6. Scan key emphasis level: keep 52px key, or return to the larger signpost?
7. Explore segments Atlas / Research / Learn with Seasons under Atlas: confirmed?
