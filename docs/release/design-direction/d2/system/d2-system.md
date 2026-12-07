# D2 system (nav + components). MOCKUP ONLY. Import `d2-system.css`; demo: `png/d2-system-sheet.png`, source `src/d2-system-sheet.html`, helpers `tools/d2lib.py` (`nav()`, `header()`, `page()`).

- **Nav**: Home, Collection, Scan, Garden, Explore. 64px + safe-area inset (mock: 34px). 12px labels, 27px flat glyphs (9px art at 3x, `d-botanical-adventure/assets/scene/g-*`). Active = gold glyph + label + 3px gold bar above. **Scan** = 52px gold notched key raised 22px above tab centre, label in row (moderate emphasis; replaces the 60px signpost).
- **Profile** = 44px avatar (player's sidekick sprite in a lavender ring, gold when on /profile) at header right on every top-level screen. Not a tab.
- **Sticky action bar** (`.d2-actions`) sits above nav (`bottom: nav-h + safe`), gradient fade, one primary max. Keyboard open: nav hidden, bar docks to keyboard top.
- **Buttons** `.d2-btn--primary|secondary|tertiary|destructive|disabled`; primary 52px, others >=44px. Notch via `.d2-notch`. Focus ring 3px white.
- **Type** (Fraunces serif + Outfit sans, both shipped by the app): display 34, title 26, section 20, body 16, label 15, caption 13 (floor). Latin names Fraunces italic.
- **Space** 4px base; gutter 16 at 390 and 320; targets >=44; adjacent targets >=8 apart.
- **Colour roles**: plum = world, ivory = reading, lavender = secondary/utility, gold = primary action + earned reward only, pink = destructive/warning.

## Destination mapping (taps from app open; "Home" = first screen)
| Feature / page | Lives in | Taps | Notes |
|---|---|---|---|
| Home | Home tab | 0 | |
| Scan | Scan tab (centre key); also Home primary button | 1 | |
| Collection | Collection tab, segment "Cards" | 1 | |
| Plant detail | Collection > card | 2 | also from Garden plant, scan result, Explore habitat |
| Garden | Garden tab | 1 | |
| Seed Shelf | Collection segment "Seed shelf"; also from scan outcome | 2 | not in nav; was Garden/outcome only |
| Quests / Field Research | Explore segment "Research" (daily + challenges); progress line on Home | 2 | the old "Quests" label is retired, term = Field Research |
| Habitats | Explore segment "Atlas" (default) | 1 | |
| Seasons | Explore > Atlas > "Seasons" row | 2 | |
| Journal | Collection segment "Journal" | 2 | |
| Learn | Explore segment "Learn" | 2 | |
| Profile | Avatar, any header | 1 | owns Account, sign out, delete, export |
| Field Board | Profile > "Field Board" row (opt-in listing lives there) | 2 | also trophy link on Home for returning players |
| Account (sign in, import) | Avatar > Account section; sign-in prompts appear in context | 2 | /account stays the sign-in door |
| Safety | Footer link on every page plus in-context notices | 1-2 | never removed from reading pages |
| Shop | Profile > "Shop the deck"; Home footer link; plant-detail CTA unchanged | 2 | not a tab, per commerce rules |

## Future "World" (NOT implemented)
Garden and Explore are separate tabs with segmented tops. A future World tab = Garden (default segment) + Atlas + Research under one tab: the tab slot count stays 5, Explore's segments move in unchanged, Learn/Seasons stay in Explore's former segment list, and routes do not change (tab label and default segment only). Nothing in the mapping assumes the two stay separate.
