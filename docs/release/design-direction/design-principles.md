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
