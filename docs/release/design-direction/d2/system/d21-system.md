# D2.1 consolidated design system (authoritative). MOCKUP ONLY.
File: `d21-system.css`. Class prefix stays `d2-` so S2 adopts it by swapping one stylesheet href (`d2-system.css` -> `d21-system.css`); every D2 class still exists. Demo: `png/d21-system-sheet.png`.

## One product, four environments
| Env | Class | Used for | Ground | Rule |
|---|---|---|---|---|
| Play | `.env-play` | Home, Garden, Scan, Reveal | deep plum #170d2b, pixel scenery | text over scenery ONLY on `.d2-plate--scrim` |
| Learn | `.env-learn` | Plant detail text, Journal, Learn, Safety | ivory #fbf4e4, ink text | reading surface; no scenery |
| Trust/utility | `.env-trust` | Consent, account, privacy, delete, export | lavender #efe8f8, plain | no illustration, no gold except the one primary |
| Collection | `.env-collect` | Collection grid | plum-900; card art supplies purple + pink | pink only on rarity/state accents, never chrome |
Shared across all four: nav, header avatar, type pair (Fraunces + Outfit), glyph set, spacing, buttons, states.

## Tokens
Colour: plum 950/900/800/700, lavender 100-400, gold 100/300/500/700, pink 100/400/600, ivory, ink, ink-2. Type (px): display 34, title 26, section 20, body 16, label 15, caption 13 (floor; 12 only for tab labels). Space: 4 8 12 16 24 32; gutter 16. Targets >= 44 (primary 52). Nav 64 + safe inset. Header 56.
## Components (all in the CSS)
Nav (5 tabs, Scan key 52px raised 22px), header + avatar, sticky action bar (solid plate, 3px top rule, above nav), buttons (primary yellow / secondary lavender / tertiary text / destructive pink / disabled), plate, segmented control, progress bar, stage marker, notch corner, focus ring, selected outline.
## Interaction states
Default, pressed (2px drop + 5% darker), focus-visible (3px white, offset 2-3), selected (segment = lavender fill; item = 3px lavender outline; tab = gold glyph + label + 3px bar), disabled (plum-700 + #d9ccf0, no shadow). Hover is not designed (touch first).
## Borders and surfaces
One border treatment: 3px solid hard line, or the 4px pixel notch for buttons. One container: `.d2-plate`. No glow, no blur, no gradient anywhere (D's scrims and the D2 action-bar fade are replaced by solid plates).
## Gold budget
Gold = the one primary action + earned reward (stage diamonds, reward line) + the active tab. Counts, labels, links and selection are never gold.

## Deprecated from D and D2 (do not use)
- D `dx.css`: raised 60px Scan signpost, chunky plate tabs, `dx-actions` fade, `dx-reward` gold bar on every note, 7-label nav, 14px mock text, per-screen `.dx-note` variants.
- D botanical `dx-extra.css`: `.go` button, `.nav n7`, 27px glyph-only tabs without a bar, dashed trail layout, staggered habitat rectangles, gold counts ("9 of 45" is lilac).
- D2 `d2-system.css`: gradient action-bar fade, text directly on scenery with a gradient scrim, 36px Scan glyph.
- S2/any: second ivory pattern (ivory sheet over card), custom per-screen buttons, blanket gradients, glowing borders, badge stacks, containers around every group.
