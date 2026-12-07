# §12 mobile investigation: MOCKUP measurements (not Safari, not a real device)

**Read this first.** Every number below comes from headless Google Chrome with mobile + touch emulation at DPR 3, driving static HTML mockups (`mobile/src/`, `home/src/`) with `tools/verify_mobile.py`; raw output in `measurements.json`. The home-indicator inset is SIMULATED by setting `--d2-safe-b` to 0 or 34px; `env(safe-area-inset-bottom)` is never exercised. None of this is evidence about iOS Safari, Android Chrome, a real keyboard, Dynamic Type or a notch. See `../UNTESTED-ON-HARDWARE.md`.

## 1. The declared fixed 140px bottom clearance is wrong whenever a sticky action bar exists

D2.1 declared "last plate needs 140px bottom padding". D2.2 derives it instead (tokens in `d22-system.css`, formula in `d22-system.md` §7):

```
bar-h(1 action)  = 2*12 pad + 52 primary + 1 rule + 14 scan-rise = 91
bar-h(2 actions) = 2*12 + 52 + 8 gap + 44 + 1 + 14            = 143
clear-b = bar-h + max(scan-rise - bar-h, 0) + nav-h 64 + safe-area-inset-bottom + 16
```

Measured: the page is scrolled to its end, then `margin` = top of the highest persistent control (action bar, nav, or raised Scan key) minus the bottom of the LAST item. Positive = the last item is fully visible above every control.

| Width | Inset | Sticky bar | Formula clearance | Margin (formula) | Margin (fixed 140) |
|---|---|---|---|---|---|
| 390 | 0px | none | 94px | **+15.9** | +61.9 |
| 390 | 0px | 1 action | 171px | **+15.9** | **-15.1 (hidden)** |
| 390 | 0px | 2 stacked | 223px | **+15.9** | **-67.1 (hidden)** |
| 390 | 0px | 2 side by side | 171px | **+15.9** | **-15.1 (hidden)** |
| 390 | 34px | none | 128px | **+15.9** | +27.9 |
| 390 | 34px | 1 action | 205px | **+15.9** | **-49.1 (hidden)** |
| 390 | 34px | 2 stacked | 257px | **+15.9** | **-101.1 (hidden)** |
| 390 | 34px | 2 side by side | 205px | **+15.9** | **-49.1 (hidden)** |
| 320 | 0px | none | 94px | **+15.9** | +61.9 |
| 320 | 0px | 1 action | 171px | **+15.9** | **-15.1 (hidden)** |
| 320 | 0px | 2 stacked | 223px | **+15.9** | **-67.1 (hidden)** |
| 320 | 0px | 2 side by side | 171px | **+15.9** | **-15.1 (hidden)** |
| 320 | 34px | none | 128px | **+15.9** | +27.9 |
| 320 | 34px | 1 action | 205px | **+15.9** | **-49.1 (hidden)** |
| 320 | 34px | 2 stacked | 257px | **+15.9** | **-101.1 (hidden)** |
| 320 | 34px | 2 side by side | 205px | **+15.9** | **-49.1 (hidden)** |

Findings:
- With the formula the last item clears every control by 15.9px (the 16px breathing term, minus sub-pixel rounding) in all 16 combinations, at both widths.
- A fixed 140px hides the last item behind the bar in every combination that has a bar: by 15px (one action, no inset) up to **101px** (two stacked actions + 34px inset). Without a bar it over-pads by 28-62px. See `png/clearance-390x844-safe34-bar2-FIXED140-fails.png` against `png/clearance-390x844-safe34-bar2.png`.
- Raised Scan key: measured protrusion above the nav edge = 14px at both widths (token `--d2-scan-rise`; the CSS now places the key so the measurement equals the token). Because the bar's bottom padding includes the rise, the key top sits 12px BELOW the lowest button in the bar: it never covers an action.
- Nav height measured 98px with the 34px inset (64 + 34).
- No horizontal scroll in any combination.

Implementation note (for later, not done here): the formula belongs in one place in the app's CSS. A screen declares how many actions its bar holds (class `has-bar-1` / `has-bar-2`); nothing else changes. Custom properties resolve where declared, so the clearance is re-declared on those classes.

## 2. Hit targets

Nav tabs measured 358x52 at 390 and 288x52 at 320 (height = nav row minus its 1px rule). Every button in the bars is at least 44px tall (primary 52). Avatar 44x44. No control under 44px in either width.

## 3. Text scaling 200% (reflow equivalent)

Simulated as the CSS viewport a 390px phone presents at 200% zoom (195x422). This is page zoom, NOT iOS Dynamic Type or Android font scale, which scale text without shrinking the viewport.

| Page | Horizontal scroll | Content clipped at right edge | Nav labels | Scan key visible |
|---|---|---|---|---|
| home-1-new | no | 0 | icon-only, names kept for AT (5) | yes |
| home-2-first-find | no | 0 | icon-only, names kept for AT (5) | yes |
| home-3-learning | no | 0 | icon-only, names kept for AT (5) | yes |
| home-4-mastery | no | 0 | icon-only, names kept for AT (5) | yes |
| home-5-research | no | 0 | icon-only, names kept for AT (5) | yes |
| home-6-collector | no | 0 | icon-only, names kept for AT (5) | yes |
| clearance | no | 0 | icon-only, names kept for AT (5) | yes |

Findings and the rules they produced (all in the system CSS or the Home build):
- First run found real defects: four Home centerpieces overflowed sideways (fanned cards, sprite beside card, two-up growth comparison, 5-across medals), nav labels truncated to "Coll..." and, after the first fix, the Scan key shrank to the 39px tab because a label rule also matched it. All fixed and re-measured above.
- Rule: under 260 CSS px wide the nav becomes icon-only (labels stay as accessible names; selected state keeps bar + cell, so it does not depend on the label). Home centerpieces drop secondary art (side cards, the sprite beside a card, the "next" sprite) and keep the real card and the action.
- Open problem: with a two-action bar at 200%, bar (143px) + nav (98px) cover 57% of the 422px viewport, leaving 181px for content. The clearance still holds (margin +15.8), but the page is barely usable. Proposed rule for implementation: below ~480 CSS px of height the action bar stops being sticky and sits at the end of the content. Not mocked here.

## 4. Long labels

`png/long-labels-*.png`: a 49-character primary action and a long plant name wrap inside their containers (no overflow at 390 or 320). German-length nav labels ("Sammlungen", "Gartenbeet") ellipsise at 320 (64px tabs at 12px); at 390 they fit. Rule: localised nav labels need a 9-character budget at 320 or the icon-only fallback. The five approved English names fit at both widths.

## 5. Reduced motion

A looping test animation computes `animation-name: spin` normally and `none` under emulated `prefers-reduced-motion: reduce` (the system block sets animation and transition to none). This proves only that the CSS media query applies in Chrome emulation; the reveal storyboard's reduced-motion alternative is owned by the Reveal work.

## 6. Selected, disabled, error and focus states

`png/states-390x844.png` and `states-320x568.png` (full page). Computed focus rings:

| Control | Ring | Width / offset | Ground behind |
|---|---|---|---|
| Primary, keyboard focus | rgb(255, 255, 255) | 3px / 3px | rgb(23, 13, 43) |
| Secondary, keyboard focus | rgb(255, 255, 255) | 3px / 3px | rgb(23, 13, 43) |
| Secondary, focus on light | rgb(23, 13, 43) | 3px / 3px | rgb(239, 232, 248) |
| Delete account permanently | rgb(23, 13, 43) | 3px / 3px | rgb(239, 232, 248) |
| Secondary, focus on ivory | rgb(23, 13, 43) | 3px / 3px | rgb(251, 244, 228) |

White on plum-950 = 18.6:1; plum-950 on lavender utility 15.56:1, on ivory 16.97:1. The 3px offset leaves a strip of ground between ring and control, so a white ring around a gold button is still separated from it. Selected tab: ivory bar + tinted cell + 700 underlined label + `aria-current` (three non-colour cues); Scan selected adds an ivory ring round the always-gold key. Disabled: plum-700 fill with #d9ccf0 text (7.79:1) on dark, #ddd3ea with #4d3b6e on light, plus a reason in the label ("needs two photos"). Error: 2px red field border + "!" glyph + specific text (never colour alone). Destructive: red outline first step, then a lavender confirmation with what is and is not deleted, Cancel first, red-filled confirm.

## What this does NOT show
- Real Safari behaviour of `position: fixed` bars when the URL bar collapses, or with the software keyboard open (D2.1's keyboard state is a grey rectangle).
- The real value of `env(safe-area-inset-bottom)` on any device, landscape insets, or Android gesture-bar insets.
- Dynamic Type / font-scale behaviour, VoiceOver/TalkBack focus order, or real touch accuracy.
