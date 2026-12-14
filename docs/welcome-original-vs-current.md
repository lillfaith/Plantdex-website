# Welcome pages: the original six against what ships now

The original welcome was a six-page tour (`WelcomeScenes.tsx` before commit `800e58e8`, 2026-12-07, which collapsed the first run to one page). An
interim restore (`137bda6e`, 2026-12-14) brought seven pages back but in a different order and with the card page moved to page 2. This lane
puts the original six back in their ORIGINAL order and keeps the location page as the one addition.

| # | Original (before 800e58e8) | Interim restore (137bda6e) | Now |
|---|---|---|---|
| 1 | Welcome to Plantdex (`welcome`) | Welcome to Plantdex | Welcome to Plantdex |
| 2 | Photograph. Check. Record. (`discover`) | Collect the deck (slideshow) | Photograph. Check. Record. |
| 3 | Collect the deck (`collect`, a flip card with Healing Traits) | Location | Collect the deck (`cards`: the automatic Home card spread, now with up to two printed traits per card) |
| 4 | Grow your garden (`garden`) | Photograph. Check. Record. | Grow your garden |
| 5 | Meet the Field Board (`board`) | Grow your garden | **Find plants near you** (`region`, the one added page; "Choose your state" when the build has no location flag) |
| 6 | Your First Find (`explore`) | Meet the Field Board | Meet the Field Board |
| 7 | (none) | Your First Find | Your First Find |

## What I did

- Reordered `SCENES` to the original order and inserted the location page after "Grow your garden". Titles are unchanged. Only the content of page 3
  differs from the original: the flip card is replaced by the slideshow the owner asked for (same title, "Collect the deck").
- Seven pages in total, the location page being the only extra. Back, Next and Skip are unchanged, and every route out still writes the seen flag.
- `welcome-pages.test.ts` fails if the order or the six titles change, or if more than one page is added.

## Decision for the owner

The brief called the card slideshow "page 2", but also asked for the original order, where "Collect the deck" is page 3 (after "Photograph. Check. Record.").
I followed the original order. If you want the slideshow second, move the `cards` line up one place in `SCENES`; no test other than the order pins
(`welcome-pages.test.ts`, `welcome-tour.test.ts`, `walkthrough.test.ts`) depends on it. The location page could equally sit earlier; it only needs to come
before the Field Board for the "region picked for you" line to make sense.


## Update (owner instruction, merge pass)
The owner confirmed the card slideshow must be page 2. `SCENES` is now: Welcome, Collect the deck (slideshow), Photograph. Check. Record., Grow your garden, location, Meet the Field Board, Your First Find.
