# D2.2 design system (authoritative for D2.2). MOCKUP ONLY.

File: `d22-system.css` (this folder). Supersedes `../d2/system/d21-system.css`. Class prefix stays `d2-`, so a D2.1
mockup adopts D2.2 by swapping one href; classes that changed meaning are listed under "Revised". Nothing here is app
code: tokens are proposals for the owner, written so an implementation could map them onto `globals.css` later.

D2.1 is the approved FOUNDATION (nav architecture, progression actions, state coverage, a11y intent). D2.2 changes the
art direction only: D2.1 put every group inside the same bordered purple plate, which read as a dashboard.

## 1. Surface tiers (the core change)
One rule replaces "one container": **choose the tier by what the content IS, not by wanting a box.** At most one
tier-3 frame per screen region; never nest a tier inside the same tier.

| Tier | Class | Looks like | Use for | Never for |
|---|---|---|---|---|
| 1 Open canvas | `.d2-canvas`, `.d2-rule`, `.d2-list` | nothing: type + spacing on the ground; 1px hairlines between list rows | headings, ordinary text, progress lines, counts, lists of links | anything that needs to be read as "a thing you own" |
| 2 Contextual surface | `.d2-surface`, `.d2-surface--scrim` | soft plum tint, no border, notched corners optional | context attached to the element above it (a hint under a card, "what's next" under a sprite); text over scenery (scrim) | a whole page section; a second wrapper round a list |
| 3 Ornamental collectible frame | `.d2-frame` | gold + lavender double rule, two gold diamond corners | genuinely valuable collectibles: a card, the Field Pass, a Field Card reward, an earned frame | buttons, info panels, progress, settings |
| 4 Ivory editorial | `.d2-editorial` (+ `--deckle`) | ivory sheet, ink text, serif heads, pixel deckle top edge instead of a border | botanical education: plant detail text, Learn, Journal page, safety reading | decisions, settings, consent |
| 5 Lavender utility | `.d2-utility` | calm lavender, one 1px border | trust and utility decisions: consent, account, privacy, export, destructive confirmation | celebration, collectibles, education |

Grounds (`.env-play/.env-learn/.env-trust/.env-collect`) are unchanged from D2.1; the foundation stays deep purple
(no global lavender or pastel wash). Lavender appears as tier 5 inside a screen or as the trust ground.

## 2. Borders and weight
- Default is **no border**. Allowed: 1px hairline (lists, action bar, nav top), 1.5px inset line (secondary and
  quiet-destructive buttons, fields), tier-3 double rule. The 3px border on every plate is retired.
- Weights: display/title serif 600; body 400; labels/secondary/tertiary buttons/unselected tabs 500; only the primary
  button and the selected tab label use 700. Outfit 800 is retired.
- Secondary button is now an outline (1.5px lavender), not a filled lavender slab, so the one gold primary is the only
  filled action on a screen.

## 3. Colour roles
Gold = the one primary action, earned rewards (stage diamonds, reward lines) and the Scan key. Gold is no longer the
selected-tab colour (see 5). Pink = decorative only (rarity accents, art). **Destructive = red** (`--d2-danger-*`),
which no other role uses.

## 4. Destructive semantic and confirmation pattern
1. First step: `.d2-btn--danger-quiet` (red outline, red label), label is verb + object ("Delete account", "Delete
   this sighting"), never "Remove" or an icon alone. It sits at the foot of a tier-5 surface, never next to the primary.
2. It opens a tier-5 confirmation (sheet or dialog) that states exactly what is deleted and what is not
   (`.d2-danger-note`), and offers **Cancel** (secondary, first in reading order, receives initial focus) and the
   confirm button `.d2-btn--danger` (red fill, white 700, label repeats the verb: "Delete account permanently").
3. Failure keeps the dialog open and says nothing was deleted (existing app behaviour).
Contrast: white on danger-600 6.54; danger-300 on plum-950 8.38; danger-900 on danger-100 8.54; danger-600 on util 6.26.

## 5. Navigation selected state
The Scan key is permanently gold because it is the app's verb, so colour cannot also mean "you are here". Selected tab =
**four cues, three of them non-colour**: ivory 4px bar on the nav's top edge, tinted cell behind glyph + label, label at
700 with a 2px underline, and `aria-current="page"`. Unselected labels are lavender-300 at 500. When Scan itself is the
current page the bar floats above the key and the key gains an ivory ring. Labels never truncate at 320 for the five
approved names; the CSS still ellipsises for scaled text (tested in `mobile-verification.md`).

## 6. Focus
One rule: `outline: 3px solid var(--d2-focus); outline-offset: 3px`. `--d2-focus` is white on dark grounds (18.6:1 on
plum-950) and plum-950 on ivory/lavender (16.97 / 15.56). The 3px offset shows ground between ring and control, so a
white ring around a gold button still has a dark gap on both sides. Tier 4/5 surfaces flip the token themselves, so a
lavender sheet on a dark screen gets a dark ring.

## 7. Bottom clearance (replaces the declared fixed 140px)
Every term is a token; the clearance is derived:
```
--d2-bar-h  (1 action)  = 2*bar-pad + primary-h + 1px rule + scan-rise          = 24 + 52 + 1 + 14 = 91
--d2-bar-h  (2 actions) = 2*bar-pad + primary-h + bar-gap + tap + 1px + scan-rise = 24+52+8+44+1+14 = 143
--d2-clear-b = bar-h + max(scan-rise - bar-h, 0) + nav-h + safe-area-inset-bottom + 16 breathing
```
No bar, no inset: 14+64+0+16 = 94. No bar, 34 inset: 128. One action + 34: 205. Two actions + 34: 257. The bar's bottom
padding includes `scan-rise`, so the raised key never covers a button. A row of two side-by-side actions
(`.d2-actions--row`) uses the one-action height. Measured proof: `mobile-verification.md` (mockup measurements only).

## 8. Other components (kept from D2.1, restyled)
Header + avatar (avatar ring now 2px), sticky action bar (1px top rule), progress bar (6px, gold only for an earned
reward track), stage diamonds + word (never colour alone), segmented control (unchanged; use sparingly), selected ITEM =
corner brackets (`.d2-sel`), not a full lavender rectangle. Field + error: 2px red border + "!" glyph + text.
`.d2-fixture` marks a value that is a mockup fixture, not production data.

## Revised vs D2.1
`.d2-plate` is gone (use a tier). `.d2-btn--destructive` (pink) is gone (use danger-quiet / danger). `.d2-tab.on` no
longer gold. `.d2-sel` is corner brackets. `.d2-btn--secondary` is an outline. `.d2-label` and `.d2-body` are lighter.
