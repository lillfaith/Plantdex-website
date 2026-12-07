# dx contract: Direction D "Botanical Adventure" (mockup system, no app code)

`dx.css` is tokens plus a small component set. Screens link it and compose freely.

## Three grounds (same product, three jobs)
| Class | Job | Screens | Look |
|---|---|---|---|
| `is-world` | play: finding, growing, rewards | Home, Scan, Identifying, Reveal, Garden | plum night/dusk, layered pixel scenery, gold only for action/reward |
| `is-paper` | learn: compare, read, decide | Photo review, Result (likely/ambiguous/weak) | warm ivory, ink text, Fraunces headings, photos as mounted prints |
| `is-plain` | trust: account, consent, permission, errors | Camera blocked, Consent, Refusal, Sign up | calm light lavender, no scenery, one small sprite at most |
The nav (plum) and the type pairing are the constant that makes the three one product.

## Shared (do not vary per screen)
Tokens (`--dx-*`), Fraunces/Outfit only, type scale, `dx-notch` corners, button variants and their meaning, notes (info/warn/quiet), nav, 20px gutter (16 at 320), sticky actions above nav, gold = primary action and meaningful reward only, pink = restrained accent (camera, warning, destructive), lavender = selected/secondary surface, ivory = educational content, min text 14px (12 only on the MOCKUP label), no uppercase microtext, one primary button per screen.
## Deliberately free (per screen)
Composition, focal structure, scale, symmetry, scenery (each world screen owns its scene; no landscape repeats), card/photo size and placement, whether art is full-bleed, paper sheet or uncontained text, which secondary elements exist at all.

## Components
Buttons `dx-btn--primary|secondary|tertiary|destructive|reward|disabled`; notes `dx-note[--warn|--quiet]`; `dx-paper`; `dx-reward`; `dx-pips`; `dx-actions`; `dx-nav`; type classes `dx-display|h1|h2|name|sci|eyebrow|body|label|meta`.
## Cards are the most desirable object on any screen
The real card artwork is the largest, brightest element, sits on a surface with a hard pixel shadow, never in a container; UI around it recedes.
## Scenery
Art is authored 130px wide, shown at 3x (390). At 320 it is centre-cropped, never rescaled. Layers: sky / far / mid / near, bottom-anchored above the nav.
## Rules kept from the app
Camera-only collection; library = identify only; suggestions never imply edible/safe; consent before sending; no invented XP/rewards (numbers shown as `[actual value]`); no timers or idle growth.
