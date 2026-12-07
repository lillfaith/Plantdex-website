# PlantDex design principles (draft for owner review)

Constraints that stay: honesty about identification, safety notice weights, no clock-driven growth, XP rules, no invented botany (see CLAUDE.md / AGENTS.md). These principles change presentation only.

## The twelve principles

1. **One hero per screen, at least half the viewport.** Home = the next adventure (scene with the last plant and one action). Scan = the plant being discovered (viewfinder fills the screen). Collection = the cards (binder, not stats). Garden = the environment (plants live in a landscape). Journal = observations (specimen plates and notes). Profile = identity (one naturalist card). Field Board = players (a podium scene, not a table). Reveal = the new collectible (card on empty ground).
2. **Screens are places or objects, not stacks of panels.** Replace the lavender column of rounded boxes with a ground (scene, paper, device) that the content sits on. Max one container level: no card inside a card inside a panel.
3. **Uncontained content.** Sprites, specimens, headings and numbers sit directly on the ground with space around them. A frame is used only when the thing *is* an object (a card, a seed packet, a photo, a device screen).
4. **Negative space is a feature (ma).** Leave 30-40% of any screen empty ground; drop secondary captions rather than shrink them. Letter-space small caps labels, do not stack three lines of grey.
5. **Layering gives depth, not glow.** Far / mid / near scenery strips, a sprite shadow, a foreground tuft crossing the HUD edge. No blur, no outer glow, no gradient buttons. Light comes from hard-edged pixel steps or flat tints.
6. **Typography pairing from what exists.** Fraunces (already loaded) for names, titles, species, big numbers, italic for Latin binomials; Outfit for UI verbs and body. Minimum 14px body, 12px only for letter-spaced caps labels with strong contrast. No text below 12px. One display size per screen.
7. **Colour roles.** Plum (`plum-950..700`) = night ground, ink and device body. Lavender (`violet-200..100`) = paper/day ground and quiet surfaces. Gold (`gold-500/300`) = reward and "new" only. Pink (`pink-accent`) = Scan/camera and the character (Scout). Card-derived colour = per-species tint sampled from its card art, used as that plant's ground, halo and tab accent. One accent per screen; never gold and pink as equals.
8. **Primary action is a physical object, not a pill.** A shutter ring, a stamp, a key, a seed. At most one per screen; the secondary is a text link. Remove gradient fills.
9. **Navigation belongs to the world.** Keep 5 destinations (Home, Scan, Collection, Garden, Journal; Profile via avatar; Learn/Quests/Seasons under World), with pixel icons that animate on select. The bar is part of the ground (a shelf, a device button row, a path), not a floating tinted strip. Preserve routes; this is reversible (PDF p20).
10. **Status without badge spam.** Discovered/learned/mastered = silhouette -> colour -> halo on the sprite or card. Counts live in one place per screen. Delete the #03-style tags, Lv. chips and "+1" stickers unless they explain themselves.
11. **Rewards are staged, skippable and honest.** Anticipation (silhouette), hit (card flips), settle (sprite lands in its Garden spot, XP shown). About 1.2 s, reduced-motion shows the end state. One-shot only, no loops, consistent with CLAUDE.md Motion rules.
12. **Pixel art at integer scale, everywhere.** `image-rendering: pixelated`, whole-number multiples, shared 8px grid; photographs (card art) are the only non-pixel imagery and always appear as objects. Never mix soft vector glows with pixel art.

## What to avoid
Nested rounded cards; gradient buttons; glows and blurred shadows; badge spam; dashboard-style stat tiles on general screens; captions under every image; 10-11px text; sticky overlays that cover actions (the persistent "Backyard Collection" bar); explaining the rules in paragraphs before the primary action.

## Focal point and composition per screen
| Screen | Focal point | Ground | Supporting |
|---|---|---|---|
| Home | Scene with last-found plant sprite large, one verb ("Find my first plant" / "Help Dandelion grow") | Dusk meadow or paper | Tiny streak/level text; deck link last |
| Scan | Viewfinder/camera area, Scout peeks in corner | Pink-tinted device or paper | Eligibility line, shutter object |
| Identification result | Photo specimen beside candidate card; confidence as words | Same ground as Scan | Retake, "None match", safety line |
| Collection | Grid of real cards; missing = silhouettes with clue | Binder/shelf | Filters as a shelf of themed covers |
| Garden | Landscape with plants planted at fixed spots | Meadow with parallax | Tap-to-open plant, stage in words |
| Journal | Specimen plates, newest largest | Paper | Date/place in margin |
| Profile | One naturalist card | Plain ground | Records below fold |
| Field Board | Podium scene with decorative sprites | Scene | Names, counts, "provisional" line |
| Reveal | Card, centred, large | Near-black plum | Single next action |

## Owner-facing checklist
Does the screen have one hero? Can I remove a container and still understand it? Is there any text under 12px? Is gold used only for reward? Is the primary action an object?

---

# Three art-direction briefs (for parallel exploration)

All three honour the twelve principles, existing fonts (Fraunces display, Outfit UI), existing routes and the safety/XP constraints. None imitates another property.

## A. Field Guide Plate
**Idea:** the app is a printed naturalist's portfolio plus Japanese stationery box. Paper and ink; every collectible is a specimen plate.
- **Palette roles:** ground = warm paper (new N2, lavender-tinted cream from `violet-100`); ink = `plum-900`; reward = `gold-500` as a small wax-seal/stamp; pink only on Scan; each plate gets a card-derived wash.
- **Type:** Fraunces italic for Latin, Fraunces roman for common names, Outfit letter-spaced caps for plate numbers ("PLATE 01").
- **Nav:** a row of five tabs printed as index tabs on the bottom edge of the page; active tab lifts and is inked.
- **Home:** an open portfolio page: last plant as a large plate, one handwritten line ("Help Dandelion grow"), generous margin; deck link as a tiny colophon.
- **Scan capture:** a blank plate with corner marks (N3); camera fills the plate window; shutter is a round ink stamp; Scout sketched in the margin.
- **Identification result:** the photo is taped above a printed candidate plate; confidence in a caption ("A likely match"), look-alike detail drawn small beside; safety line as a footnote.
- **Collection:** a binder of plates two-up; unfound = faint outline with plate number and clue; themed covers as stationery boxes.
- **Garden:** an herbarium sheet per plant in a pinned grid; sprites as pressed specimens growing through stages; page turns instead of scroll jumps.
- **Reveal:** plate slides out of an envelope, wax seal presses, card appears centred on bare paper.

## B. Pocket Dex
**Idea:** you hold a small handheld field computer; the screen shows the game, the device shell is the chrome.
- **Palette roles:** shell = `plum-700..950` with lavender buttons; screen ground = four-tone lavender/plum ramp; gold = LED/reward; pink = camera lens ring; card-derived colour only inside the screen.
- **Type:** Fraunces for names on the "screen", Outfit caps on the shell labels.
- **Nav:** the device's physical key row (N4), one key per destination, pressed state is a pixel inset; a d-pad scrolls lists.
- **Home:** the device idling: big sprite breathing in a diorama window, status line ("Next: find Dandelion"), single big A-style key = Start hunt.
- **Scan capture:** screen becomes a viewfinder with brackets (N5), side LED glows once on focus; shutter key on the shell; Scout as an on-screen assistant.
- **Identification result:** dex page: big portrait left, number and fixed fields right (name, Latin, season), candidate list as menu rows with a cursor; "None match" is the last row.
- **Collection:** roster list beside a large preview; silhouettes for unseen; count shown as "found/45" in the shell header only.
- **Garden:** a small diorama screen with plants on a grid; cursor selects, tap shows stage in words.
- **Reveal:** screen blanks, silhouette, a scan-line wipe, card flips, device LED blinks; "Scan another" key.

## C. Dusk Meadow World
**Idea:** the whole app is one evening landscape you walk through; screens are places.
- **Palette roles:** sky/ground = `plum-950..700` to `violet-900`; grass and mid layers sampled from the existing forest greens; gold = fireflies and reward; pink = Scout and Scan sunset band; card-derived colour = that plant's flower in the near layer.
- **Type:** Fraunces large headings sitting directly on the scene; Outfit labels on dark scene areas only (contrast >= 4.5:1).
- **Nav:** a path of five stones/signposts along the bottom foreground (N6); selected stone lights and a sprite stands on it; foreground tufts overlap the bar.
- **Home:** meadow at dusk, the last-found plant large mid-ground, a lantern-like prompt with one verb; progress as fireflies counted in words, not a bar.
- **Scan capture:** camera feed with the same horizon silhouette along the bottom; Scout waits at the edge; shutter is a glowing seed ring.
- **Identification result:** the photo is a picture frame hung on a fence post; candidate plants are small sprites standing beneath it; the chosen one steps forward.
- **Collection:** a long shelf-wall/stone wall of cards in niches (reuse Seed Shelf wood logic), silhouettes as empty niches.
- **Garden:** the hero screen: the full meadow with each plant at its own spot (N1 + N7), parallax scroll sideways, halo on the mastered plant.
- **Reveal:** night falls on the meadow, a lantern lights a silhouette, card flips, sprite plants itself in the garden spot (PDF reward sequence).
