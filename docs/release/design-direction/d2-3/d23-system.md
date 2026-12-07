# D2.3 system delta (on D2.2: `../d2-2/d22-system.md`, `d22-system.css`)

Read D2.2 first; only changes are listed. CSS: `d23-system.css` (linked after d22).

## 1. Nav
- Five tabs unchanged: Home, Collection, Scan, Garden, Explore. Avatar opens Field Pass.
- **Scan has two distinct states.** Resting: gold key, ink glyph. Selected (aria-current): key turns ivory with a gold ring, so it reads as "you are here" and not as the permanent verb. Previously the key looked selected all the time.
- **One active indicator** for the other four: ivory top bar + tinted cell + underlined bold label. No dots, glows or second cues.
- Nav is hidden during reveal and while a keyboard is open; the nav is a shared shell component with the sticky action bar. Bottom clearance = action bar + nav + safe area, measured from real controls.
- Simulated surfaces carry no fake system bars or home indicator; "mockup" provenance sits outside the frame (README, file names).

## 2. Four environments (one per screen, never mixed in a frame)
| Env | Ground | Screens |
|---|---|---|
| PLAY | deep purple, scenery, sprites | Home, Garden, Scan, discovery reveal |
| COLLECTION | dark quiet gallery, card art dominates | Collection grid |
| LEARN | ivory field guide, plum serif | Plant profile, learning, Research, Journal |
| TRUST | calm neutral lavender | Auth, privacy, consent, settings, errors, destructive confirms |
Shared across all four: type (serif identities/headings, Outfit labels/body), 4px scale, 16px gutters, button geometry, pixel icon family.
Classes: `env-play`, `env-collect`, `env-learn`, `env-trust` (d22).

## 3. Card stage tokens
| Stage | Treatment | Not colour alone |
|---|---|---|
| Undiscovered | subdued card back, number, no gold | "Undiscovered" label |
| Discovered | original art, plain | label / sprout |
| Learned | lavender 2px edge | "Learned" label |
| Mastered | gold edge + restrained ornament | "Mastered" label |
Gold on a card means an earned milestone only. The undiscovered frame must never use gold (earlier mockups drew gold corner brackets on a locked card).

## 4. Achievement insignia
`assets/insignia/<id>.png` and `<id>-locked.png`, 20x20 art px at x3 (60px), same medallion, border and palette; ids are exactly the 16 in `src/lib/achievements.ts`. Used on Home F, Field Pass, reveal and detail via `.ins`. Locked variants are tonal violet, never gold. Names and conditions come from the achievement definition; the art is decoration. Owner review set: `png/insignia-sheet.png`.

## 5. Rules carried
One dominant action per screen; gold = primary action or earned milestone; no dotted fixture underlines or fixture footers on the simulated surface; copy uses product vocabulary only.
