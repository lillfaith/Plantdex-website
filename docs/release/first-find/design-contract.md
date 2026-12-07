# First-find design contract (`ff-*`), ui/first-find-3

Scope: Home first-time state, Scan stages and results, reveal/payoff, Garden action. Not the whole app.
Everything is in `src/app/globals.css` (ui-owned), section "FIRST-FIND DESIGN SYSTEM". No new colours: mixes of deck tokens.
Scan/coordinator agents: use these class names; if you need a class that is missing, file `agents/requests/ui-*.md`.

## Surfaces (pick by job)
| Class | Use | Text |
|---|---|---|
| `ff-ground` | deep plum card: results, notices, camera area | light tokens (reset even inside `data-ground='lavender'`) |
| `ff-ground--stage` | the scan stage and the plant intro (deepest, dusk at top) | light |
| `ff-reveal` | earned moment only (gilt edge + glow). Nothing else may use it | light |
| `ff-paper` | cream panel for text that is read (requirements, explanations, result detail) | ink |
| `ff-lilac` | one chip/strip of selective lavender | ink |
Radii: `--ff-r-sm .75rem`, `--ff-r-md 1rem` (notices, paper), `--ff-r-lg 1.5rem` (grounds), pills 9999px (buttons). Glow `--ff-glow` is reserved for reveal/reward.

## Buttons: `ff-btn` + ONE variant (+ `ff-btn--block` for full width). min-height 48px (tertiary 44px).
`ff-btn--primary` (gold; ONE per screen) / `--secondary` (outline) / `--tertiary` (text link) / `--destructive` (pink, never gold; removing the player's own data) / `--reward` (Garden action after a verified award, with `ff-reveal`) / disabled or locked: `disabled`, `aria-disabled="true"` or `.is-locked` (dashed; put the reason in a nearby `ff-meta` line, not a tooltip).
Links in running text: `ff-link`.

## Notices: `ff-notice ff-notice--{info|warn|error|earned|quiet}` with `<p class="ff-notice__title">` + body.
Map for `ScanOutcomeKind`: pending=info, library=info, signed-out=info, weak=warn, ambiguous=warn, unsupported=quiet, repeat=quiet, rejected/offline/timeout/refused=error, confirmed-new=earned (only an authoritative award; the real reveal is `ff-reveal`, not this notice). Camera blocked=warn. Always one notice with one next action (`ff-btn--secondary` or `--primary` below it).

## Type scale (class -> use)
`ff-title` page title 30px / `ff-h2` section 20px / `ff-cardname` plant name 22px / `ff-label` UI label 15px / `ff-body` 16px / `ff-meta` secondary 13px (the floor) / `ff-critical` safety-critical sentence (bold, pink rule) / `ff-eyebrow` uppercase only for a plant's own moment ("New card"), not for labels.

## Layout helpers
`ff-actionbar` (sticky, always above the fixed nav; `--row` for two buttons), `ff-plinth` (sprite stands on lit ground), `ff-photo` (the player's photo), `ff-steps` (decorative step dots; text says the step), `ff-progress` with `--ff-fill` (determinate; no infinite animation), `ff-rise` (one-shot entrance; reduced-motion safe).

## Per-screen expectations (markup the scan agent owns)
- Capture: `ff-ground--stage` wrapper; plant character (`PlantSprite`, Dandelion flowering via `ScanScout`) above the camera tile; one `ff-btn--primary ff-btn--block` "Take a photo"; library = `ff-btn--tertiary` "Identify from library (identify only)". Player copy only: no "(test)", "preview", flag or provider-config wording in the UI; diagnostics go to `data-*` attributes.
- Review: `ff-photo`s in a row, `ff-btn--primary` "Identify this plant", `ff-btn--tertiary` "Retake". Consent: `ff-paper` with the provider sentence + `ff-btn--primary` "Send photo and identify".
- Identifying: `ff-ground--stage`, the photo, `ff-progress`, one status line (`role="status"`).
- Result: `ff-ground` with the player's photo (`ff-photo`), `ff-cardname` common name, `ff-meta` scientific name + `ff-notice` for uncertainty, then ONE next action. Look-alike/trait detail goes on `ff-paper`.
- Refusal / error: one `ff-notice--error`; never stacked with a second notice.
- Reveal (ui-owned `DiscoveryCelebration`): `ff-reveal`; Garden action `ff-btn--reward`; `Scan another` `ff-btn--secondary`; both in `ff-actionbar`.
Data attributes already used by tests (`data-scan-outcome`, `data-earned`, etc.) are unchanged; classes only.
