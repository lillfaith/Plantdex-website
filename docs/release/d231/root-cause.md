# D2.3.1 root-cause audit (computed styles on the real export, cd2ad27f)

Method: `next build` export served locally, Playwright `getComputedStyle` on `main`, `.page-atmosphere`, `body`, headings, per route (390x844).

## Why the real build did not look like the approved screens

1. **A second design system was still live: "Lavender Ground v3".** Every route's `<main>` carried `data-ground="lavender"`. That attribute drove ~160 rules in `globals.css` that
   (a) flipped the *text tokens* (`--color-violet-50..400`, `--color-gold-300/400`) to dark ink for a light page,
   (b) repainted every `.panel`, `bg-plum-*`, `aside`, `[role=note]` as pale lilac with a pink drop,
   (c) set `html`/`body` to a per-route lavender (`body:has(main[data-shade=...])`),
   (d) hid `SiteDecor` and re-lit the footer lavender, and
   (e) rewrote `--pt-*` page-theme variables to light values.
   The D2.2/D2.3 screens were built as an additive `d2-*` vocabulary on top; they never turned the old regime off.
2. **Collection**: page theme `collection` defined `--pt-a:#c9a4f8` (lavender) and the fixed `PageAtmosphere` painted it full-page; the dark gallery was a box on top (dark-on-lavender, and the tab labels were violet-on-plum).
3. **Garden P0 contrast**: Garden's atmosphere was the dark *garden* theme, but `main[data-ground=lavender]` still flipped the text tokens to dark ink (`rgb(61,10,99)`), so title, description, count and labels were dark purple on dark purple.
4. **Body**: a four-wash radial stack (magenta bloom, vignette) painted under every page, so even "dark" pages were not the approved flat midnight.
5. **Page themes**: nine multi-light gradients (`--pt-b/--pt-c/accents`, vignette, dotted top line) over the flat ground; the approved screens carry none.
6. **`data-palette="card"`**: pale-tile overrides (`dl.grid > div`, `[data-part=board] a`, ...) for the lavender regime.
7. **Fonts/buttons**: display type resolves to Outfit everywhere; the serif (`--d2-serif`, Fraunces) existed only as `d2-*` classes and was not applied by legacy headings. Fixed per-screen below, not with global overrides.

## Central fix (this commit)
* Removed every `[data-ground=lavender]`, `[data-palette=card]` and per-route `body/html:has(main[data-shade])` rule (postcss pass, 157 selectors).
* `data-ground="lavender"` -> `"midnight"` on all routes. Nothing selects on it any more; the token flip cannot apply.
* `body` background is flat `--d2-plum-950`; `.page-atmosphere` is a single flat fill (`--pt-a`: plum-950, collection plum-900). No gradients.
* `page-themes.test.ts` now pins flat ground and fails if the lavender regime returns.

## Left on purpose
* Journal / Learn glossary / Research are ivory in D2.3 (env-learn). They are dark with correct contrast after this change (ACCEPTABLE DEVIATION, listed in the fidelity report).
