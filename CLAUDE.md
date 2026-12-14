# CLAUDE.md

**Read [`AGENTS.md`](./AGENTS.md) first.** It is the authoritative product spec — goals,
roadmap, safety rules and hard prohibitions — and it governs every change to this repo.
This file only adds the mechanics of working in this codebase.

## Current stage

**V0.2 complete**, plus three-stage card mastery, Field Research, the sources/safety
presentation work, contrast/polish, the **Seed Shelf** (see below), and **V0.3 accounts** (Supabase auth + server-persisted
collections). The Herbdex works fully signed-out against local storage, or signed in with
progress synced to Supabase — see "V0.3 accounts" below, **V0.4 commerce** (a Stripe
Payment Link behind `/shop`, see "V0.4 commerce" below), and the **player profile** at
`/profile` (see "Player profile"). Not yet built: QR (V0.5).

## Working as one of several agents

If your branch is `agent/*`, `coord/*`, `ui/*` or `proto/b/*`, you are one lane of several. Read
`agents/README.md` first: who owns which file (`agents/ownership.json`, enforced by a hook, a test and a PR
check), the Shared Change Request process, and what counts as done. The production branch deploys to
plantdex.online; **never push to it or to `integration`, never dispatch a workflow, never touch a credential**.
Standing owner decisions are in `docs/agent-workflow/decisions.md`.

## Commands

```bash
npm run dev        # dev server
npm run verify     # lint + typecheck + test + build — run before pushing
npm run check:edge # deno check on supabase/functions — what verify structurally CANNOT do
npm test           # vitest
npm run build:deck -- --source /path/to/card-pdfs   # regenerate deck data + art (needs all 45)
python3 scripts/build_deck.py --source deck-source --only 11,24,31   # patch a few reprinted cards
npm run build:chips                                # regenerate the 112px card chips
npm run build:scout                                # regenerate the scan page's scout sheet
python3 scripts/build_scan_scout.py --preview 3     # print one frame of its gesture as text
npm run build:structures                           # regenerate the skeletal formulas
python3 scripts/build_sprites.py                   # regenerate the animated portraits
python3 scripts/build_sprites.py --preview <herb-id> [--frame N]   # print a frame as text
python3 scripts/audit_sprites.py                   # face placement, connectivity, stale builds
python3 scripts/audit_sprites.py <herb-id> [...]   # just those sprites (skips the stale-build check)
```

## Architecture rules

These exist because AGENTS.md requires them. Breaking one is a bug, not a style choice.

- **XP and level thresholds live only in `src/lib/progression.ts`.** Components must read
  `progressFromState()` / `progressFromXp()` and never contain a threshold literal.
- **XP is derived, never stored.** Persisted state is only
  `{discoveries, learned, mastered, research, achievements}`; XP is summed from those
  records. This is what makes repeat-XP structurally impossible rather than merely guarded
  — do not add an XP counter to stored state, client-side or server-side.
- **Every stage transition is idempotent.** `applyDiscovery()`, `applyLearned()` and
  `reconcileMastery()` each return the *same object* when there is nothing new to record.
  Covered by `src/lib/herbdex-reducer.test.ts` and `src/lib/mastery.test.ts`; keep those
  tests green.
- **A card has three stages, and they only ever go forwards** (`src/lib/mastery.ts`):
  discovered → learned → mastered. Discovery is never gated behind the other two —
  AGENTS.md requires finding a plant to unlock its card immediately. Mastery is *recorded*
  rather than recomputed, so deleting the sighting that earned it can never take it back.
- **The knowledge check may only ask what a card prints.** `src/lib/knowledge-check.ts`
  draws the answer from the card in hand and every distractor from other real cards. It
  must never ask about identification, edibility or safety, where a wrong answer could
  matter outdoors. `src/lib/knowledge-check.test.ts` enforces both rules across all 45
  cards.
- **Field Research derives progress and records completion** (`src/lib/research.ts`). A
  step measures itself from the current world; no task stores a counter. Completion is
  written down once and never revoked, so a challenge finished in spring does not un-finish
  in summer and a task completed by logging a sighting survives that sighting's deletion.
- **THERE IS NO FIELD RESEARCH SCREEN (owner decision, December 2026).** The `/herbdex/research` route, its
  Field Card reward panel and every link, teaser, tour step and scan/celebration readout that pointed at it were
  removed. The ENGINE is untouched and runs silently: tasks still progress and complete, completions are still
  recorded, still pay XP and Field Board points, and still feed achievements and titles. A Field Card unlock is
  announced by the discovery celebration; the XP countdown lives on the level bar. Do not re-add a surface
  without the owner. A research completion is never an earned-moment toast.
- **A research task may only group cards by something printed on them** — season, encounter
  rate, card number. This is why there is no Pollinator Challenge despite AGENTS.md
  suggesting one: the cards carry no pollinator data, so choosing the species would be
  inventing botany. Pinned by `src/lib/research.test.ts`.
- **No research task may be impossible.** The deck holds exactly one winter card, so every
  target is sized against real deck supply. `research.test.ts` masters the whole deck and
  asserts every standing task then reports itself complete.
- **A daily only pays once it has been offered.** `reconcileResearch` takes the *active*
  tasks, not the registry — otherwise every eligible daily would silently complete the
  moment its condition happened to be true.
- **The garden mirrors mastery; it is not a second progression system.** `src/lib/garden.ts`
  maps each mastery stage to exactly one growth stage and reads no clock at all, which is
  what structurally rules out watering meters, timers and idle growth.
  **REAFFIRMED BY THE OWNER, 2026-11-19:** growth follows discoveries, learning and mastery and never
  waiting or daily chores. "Mystery plants" outside the Garden may encourage outdoor discovery, but must
  not introduce automatic growth timers. A retention idea that needs a clock belongs outside the Garden or
  is a decision for the owner.
  **THAT IS A PLANTDEX PRODUCT DECISION, NOT AN AGENTS.md REQUIREMENT**, and this file used to
  claim otherwise. AGENTS.md contains the word "garden" zero times in 799 lines, and
  "watering", "idle", "busywork", "grind" and "energy system" zero times each; its only
  adjacent line is "no misleading countdown timers", under CUSTOMER TRUST, about the
  storefront. `src/lib/mastery.ts` carried the same false attribution for
  `SIGHTINGS_FOR_MASTERY`. Both are corrected in place. The rules are kept on their own
  merits — but they are ours to revisit, and a preference dressed as an inherited prohibition
  is one nobody re-examines. Before citing AGENTS.md in a comment, grep it.
- **A garden tile answers two questions, and the drawing already answers a third.** It used to
  print the GROWTH word under a picture of that growth — "Sprout" beneath a sprout — which is
  the one thing on the tile carrying no information. It now prints the MASTERY word (why this
  plant is here) and the next action (what moves it), reusing `MASTERY_STAGE_LABEL` and
  `nextStageHint` rather than writing a third set of strings. `MASTERY_BY_GARDEN_STAGE` is the
  inverse of the map that got the plant here and is pinned as an exact inverse in both
  directions, because an inverse that silently drifts renders `undefined` on a tile. The
  action line is simply ABSENT once mastered — a shorter tile is what "finished" looks like —
  and `nextStageHint` is also what the profile's sidekick line reads, so there is one phrasing
  of each step and not two free to disagree.
- **The hint was `sr-only`, which is a strange place to keep the only answer to "what now".**
  Every stage already computed its next step and showed it to nobody but a screen reader. Now
  that it is visible it is NOT also duplicated to one, or a screen reader hears it twice.
- **A plant has grown only if it moved FORWARD since this session last SHOWED it.**
  `garden-moments.ts` is session-scoped and deliberately unpersisted, the same call
  `unlocked-field-cards.ts` makes and for the same reason: a reload shows the new stage as
  simply held rather than re-announcing something won last week, while a player still moving
  around the app sees the moment. It buys no storage key, no migration and NO PER-ACCOUNT
  SCOPING — nothing is written down, so nothing can leak between accounts on a shared device.
  Forward only: mastery never reverses, so a backward move is the collection changing identity
  underneath us (signing out mid-session), and that must not read as a reward. Replaced, never
  appended, same rule as `justUnlocked`. An id never shown is not an advance, which is the
  whole of the arrival fix.
- **Extend the level ladder upwards; never re-tune existing thresholds.** Raising one
  demotes players whose XP has not changed. Pinned by `src/lib/progression.test.ts`.
- **Bump `STORAGE_VERSION` only together with adding it to `MIGRATABLE_VERSIONS` in
  `parseState()`.** An unrecognised version degrades to an empty collection, so a bare bump
  silently wipes real save data. The single-pass migration there is only valid while schema
  changes stay purely additive; the first rename or reshape needs a real per-version branch.
- **`HerbdexState` holds only what XP is derived from, plus achievements.** Reveals, field
  sightings, the daily research board and the player profile award nothing, so they live in
  their own stores with their own keys — which is also what keeps the V0.3 server's surface
  small.
- **Herb ids come from the scientific name, never the common name.**
- **Achievements are keyed by stable `id`**, and predicates are pure functions of state so
  they can be re-evaluated from scratch (this is what makes retroactive unlocks work).
- **Skeletal formulas are generated too.** `src/components/chemistry/structures.tsx` comes
  from `scripts/chemistry/build_structures.py`; edit that and re-run `npm run build:structures`,
  never the `.tsx`. Geometry is COMPUTED from a bond-length lattice and never hand-placed, for
  the same reason sprite parts are measured rather than inferred: a ring that is nearly regular
  reads as decoration, and a substituent whose position was assumed rather than measured lands
  on top of something. Two bugs here were exactly that — a hydroxyl placed 0.09 units from a
  ring carbon, and a "core" whose four free vertices were ordered by SORTING THEM ON POSITION,
  which put a double bond straight across the middle of a pyran ring on roughly twenty cards.
  Ring atoms are walked, never sorted. Every new structure must be rendered and read back
  before it ships; anything not both accurate and legible at plate size is dropped rather than
  shipped, which is why rutin, taraxasterol and ellagic acid are deliberately absent.
- **The generator must produce the same bytes on every machine, and that is not free.**
  `structures.tsx` is generated and committed, so a generator that depends on the host's libm
  fails `structures.generated.test.ts` for everyone except whoever last ran it — and the only
  way to "fix" that is to commit your own platform's arbitrary choices over theirs. Two causes,
  both now closed. FIRST, THE SIGN OF ZERO: 236 coordinates here are mathematically zero and
  arrive as a few femtounits of trig residue, and `f"{-0.0:.1f}"` prints `-0.0` where `0.0`
  prints `0.0` — so the printed sign belonged to whichever libm computed the cosine. `_c()`
  snaps anything under `QUANTUM` to a true zero, and a test asserts no `-0.0` survives in the
  output rather than trusting the helper, because there were FIVE format sites and a sixth
  would bypass it. SECOND, TIES DECIDED BY THE LAST BIT: the ring-walk direction in
  `glucopyranose` (18 exact ties, an anchor on the ring's own axis of symmetry), the gap-width
  tiebreak in `free_point` (3 ties, half a ULP apart), the `>` in `branch` between two
  symmetric continuations, and the `legibility` searches behind vitexin and aucubin (a 4-way
  tie at exactly 22.0). Every one compared raw floats that are EQUAL in exact arithmetic.
  `steady()` puts them on a 1e-9 grid — measured to sit above the largest tie margin (4e-12)
  and below the smallest genuine one (1.3e-01) — and every remaining tie breaks on an integer,
  an index or generator order, never on a coordinate. Verified by re-running the generator
  under eight simulated alternative libms, each perturbing `cos`/`sin`/`atan2`/`hypot`/`sqrt`
  by a ULP self-consistently: all eight now produce identical bytes.
- **A generated-file test that passes locally is not evidence it is reproducible.** This one
  was deterministic on one machine — five runs and three `PYTHONHASHSEED` values gave an
  identical file — and still divergent across two. Determinism and reproducibility are
  different properties; only the second is what a committed generated file needs.
- **Adding a molecule is TWO edits, and doing only the first ships a placeholder box.** The
  geometry goes in `build_structures.py`; the entry in `compounds.ts` then has to name it.
  Do only the geometry and everything is green — the structure is in `STRUCTURES`, the types
  are satisfied, `molecule(undefined, …)` is a legitimate entry meaning "named honestly, not
  drawn yet" — and the card renders an empty frame. That shipped for nepetalactone,
  citronellol and geraniol and was caught by screenshotting the page, not by any test, so
  `compounds.test.ts` now fails on a compound left undrawn while a structure of its own name
  exists.
- **A `chemical-class` may carry a `scaffold`, never a `structure`**, and only when one
  genuine skeleton defines the whole class (a catechin *is* a flavan-3-ol). Tannins, saponins,
  alkaloids, glycosides, lignans and sesquiterpene lactones have no single skeleton and must
  never get one — `compounds.test.ts` lists them explicitly. The scaffold renders ghosted and
  captioned "Shared core", and its note must say in words that members differ; that caption is
  what stops the drawing being read as "this is the compound".
- **Deck data is generated.** Edit the `DECK` table in `scripts/build_deck.py` and re-run;
  never hand-edit `src/data/herbs.json`.
- **No invented botany.** Every herb field must come from the physical card — fronts and
  backs are both transcribed in `scripts/build_deck.py`. Where a card contains an error,
  transcribe it faithfully and record it in `KNOWN_CARD_ISSUES`; never silently correct it.
- **A reprint of a few cards is patched with `--only`, not rebuilt.** A full run needs all 45
  print masters and fails rather than writing a partial deck, which is right for a rebuild
  and useless when three corrected PDFs arrive and the other 42 are a folder nobody wants to
  move. `--only 11,24,31` rebuilds exactly those, carries every other card through from the
  existing `herbs.json` untouched, and keeps the rest of the run identical — same stat
  re-count against the artwork, same table validation, same all-or-nothing failure. It
  regenerates the deck-level metadata from the tables, so a `KNOWN_CARD_ISSUES` entry
  removed alongside a corrected transcription actually reaches the app.
- **A `KNOWN_CARD_ISSUES` entry is removed only when the printed card is genuinely fixed**,
  in the same edit as the new transcription. Cards 11, 24 and 31 each carried another card's
  back (11 was Dandelion's; 24 and 31 were both Sumac's) until the August reprint corrected
  them. Removing an entry to tidy the list would have the app deny an error still in a
  buyer's hands. `deck.test.ts` also pins the shape of that bug directly: no two cards may
  share four or more of the six back fields. Four is measured, not guessed — all four bad
  pairings cleared it before the reprint and no pair reaches it after, whereas an exact-match
  check would have caught only card 31 and called the deck clean.
- **Where a card's error is a hazard, BOTH layers fire and neither substitutes for the
  other.** Card 31's reprinted back lists "Leaf" and "Shoot" among usable parts, and elder's
  leaves and green shoots are not safely usable — so it carries a `KNOWN_CARD_ISSUES` entry
  *and* a `SITE_CAUTIONS` entry. They answer different questions: the note says "your card is
  wrong", the caution says "here is the risk", and each alone leaves the reader with half of
  it. The transcription itself stays untouched — the usable-parts list still reads exactly as
  printed — and neither ever becomes a `CARD_WARNINGS` entry, which is reserved for warnings
  the card really prints (only card 33). `card-cautions.test.ts` pins all three halves.
  Note the two render in different places by design: `LockedHerb` shows the caution but not
  the note, because a locked page has no transcription for the note to be about.
- **Icon labels and disclaimer text are the deck's own**, taken from the Icon Cheat Sheet
  (card 46) and Disclaimer (card 47). Change them in the build script, not in components.
- **"Healing Traits" must always render with its non-claim framing.** It is the deck's
  heading for traditional use, not a statement that a plant treats anything.
- **A warning printed on a card (`herb.warning`) must render above the discovery CTA**,
  never collapsed behind an interaction.
- **Reveal is not discovery.** `src/lib/reveals.ts` is a *separate* store with its own
  storage key and never touches `HerbdexState`. Revealing shows a plant's entry for
  reading; it awards no XP, does not count toward the collection, and leaves the card a
  silhouette in the grid. Keep them separate — the V0.3 server owns discoveries and must
  never learn about reveals.
- **A `<dialog>` that reports the result of an action must outlive the state change that
  action causes.** This has bitten twice. The discovery celebration lives in `HerbDetail`,
  not `DiscoverPanel`, because discovering swaps the locked view for the full one.
  `KnowledgeCheck` is rendered unconditionally by `MasteryTrack` and hides only its trigger
  button, because passing the check advances the stage and re-renders the branch it would
  otherwise have been mounted inside. Both must also keep a *stable position* in the tree,
  or React recreates the `<dialog>` underneath itself.
- **Contrast is a property of the token, not a per-component decision.** Every shade used
  as text clears WCAG AA against the *composited* background it actually sits on, and the
  browser suite measures that from the rendered page rather than from the stylesheet —
  static maths under-reports, because a chip inside a `.panel` sits on panel-plus-tint. If
  a shade is too dim for the text you are placing, move up the ramp; do not add a colour.
  `violet-500` is the placeholder shade and is not for content.
- **Every text colour must resolve to a deck token.** `text-violet-100` was undefined for
  32 usages and silently fell through to Tailwind's stock violet; the suite now fails on
  any text colour that is not in the palette.
- **`SafetyNotice` appears on the Herbdex and every herb page.** Do not remove it, and do
  not soften traditional-use wording into medical claims. It has two weights: `brief` for
  pages that only list or track plants, `standard` for any page where ingestion,
  preparation, identification or medicinal traditions are discussed. Choosing `brief` on
  such a page is a safety regression, not a design tweak.
- **The full disclaimer lives in exactly one place — `/safety`.** It was previously repeated
  in full on three pages, which is how a warning stops being read: by the third identical
  block people scroll past it. `standard` now takes a `context` naming the risk *that page*
  raises, which is shorter and far likelier to be read than a general disclaimer someone has
  already skipped twice. Every notice links to the full text. A warning may only be
  shortened by making it **more** specific, never less.
- **Say each safety point once, where its content is.** "Traditional use is not evidence"
  was appearing four times on a single herb page. It now sits under the Healing Traits
  heading it qualifies, and nowhere else.
- **The sources section states what is NOT sourced**, not just what is. Listing only
  existing citations lets a reader assume the rest are cited too — worse than looking thin
  for a product about plants people take outdoors. `sectionCitations()` returns both halves
  for exactly this reason.
- **The deck is Collection 01, and nothing may claim a second collection exists.**
  `src/lib/collection.ts` resolves membership rather than stamping it on generated data,
  and `COLLECTIONS` holds exactly one entry until a second deck is really printed — pinned
  by `collection.test.ts`. Foreshadowing copy may say more are *planned*; it may never
  invent a date, name, size, price, preorder, waitlist or scarcity claim, and must never
  imply the current 45 cards are incomplete.

## Animated plant portraits

Every one of the 45 cards has a creature portrait: a pixel-art sprite sheet built by
`scripts/build_sprites.py` from an authored module per species in
`scripts/sprite_sources/`. `public/cards/animated/*.png` and `src/data/sprites.json` are
both generated — never hand-edit either, for the same reason `herbs.json` is off limits.

- **A sprite is a creature, not an icon, and every species moves differently.** Each one
  has a named trademark gesture that comes out of that plant's own botany — plantain gets
  trodden on and springs back, wood sorrel folds its leaflets over its own face, mint
  re-renders itself in ice, ragweed sneezes and then checks whether anybody saw. Two
  sprites sharing a gesture is the failure this whole set was rebuilt once to avoid;
  `plant-sprites.test.ts` guards the weakest available proxy for it, that no more than a
  few species share a `personality` label.
- **Part placement is MEASURED from the assembled art, never inferred from the parameters
  that produced it.** This is the bug the set produced over and over: `flower_head` trims
  empty rows, shading moves the face patch, and a squashed body does not move its face
  the way its radii suggest. `_face.py` reads the finished rows (`face_box`, `on_face`,
  `face_shift`) and every feature origin comes from it. `scripts/audit_sprites.py`
  renders every frame of every sprite and fails on any feature pixel that landed on
  something that is not its face — run it after touching any sprite.
- **THE ORGAN THAT SURROUNDS THE FACE *IS* THE `flower_head`; anything on top is a second
  part layered over it.** Dandelion's mane is not a ring drawn beside a head — it is the
  generator itself, 27px wide with the face oval carved out of its middle and the lobes ARE
  the ray florets. The coneflower was first drawn the other way round: a small low-amplitude
  dome carrying the face, with the rays hung beside it as a separate part. The cone read as a
  headband and the rays read as pigtails, and six rounds of tuning could not fix it because
  the composition was wrong rather than the numbers. It is now the generator run TWICE — a
  wide pink ray mane with `face_rx = 0`, and a smaller orange cone laid over its middle
  carrying the face — which is the plant's own anatomy and costs one extra call. When a
  species has a disc inside a ring, that is the shape to reach for.
- **A CONCENTRIC SECOND ORGAN READS AS A PICTURE FRAME, and `face_dy` is the way out.**
  Stacking two heads is only half the job. The coneflower's cone was first drawn the same
  size as its own face, leaving ~1px of orange around the cream — a headband, and next to
  the dandelion the sheet was a purple dandelion. Growing it until the rim was even all
  round produced something worse: a uniform band of one colour family around a cream oval
  is what a frame IS, so it read as a portrait hung on a wall. Seating the face 1.1px BELOW
  the cone's centre puts four rows of cone above it and one below, and the organ reads as a
  dome rising over the face. That is also the botany — a disc standing proud is the whole
  difference between a coneflower and a daisy. It generalises: an inner organ centred on the
  face is a frame; an inner organ the face sits LOW in is a dome.
- **WHERE A STRUCTURE CANNOT CARRY A FACE, THE FACE GOES IMMEDIATELY BELOW IT.** Mullein
  states this in its own docstring and the cattail proved why it is a rule rather than a
  preference. The eyes need eight pixels of face to sit in, which puts a floor of about
  thirteen on any organ carrying them — and a cattail spike is roughly four times taller
  than it is wide, so a face-bearing spike on a 28px canvas comes out SQUARE. Four passes
  produced a brown bottle with a cork in it, and reshading cannot fix an aspect ratio. The
  spike is six wide now, which is close to the plant's own proportion, and the face sits on
  the clump of leaf bases underneath. Grep the deck before inventing a composition: pine,
  horsetail, yarrow and mullein had already met most of these walls.
- **PARTS PAINT IN ORDER, so anything that crosses the face lands UNDER the features.** The
  cattail's pollen fell down through the head and put a gold speck beneath one eye —
  `audit_sprites.py` reported it as the EYES being off-face, which is the right failure with
  a misleading subject. Route loose elements clear of the face rather than reordering the
  parts, or the thing falling in front of the plant ends up behind it.
- **THE BLUSH SITS AT `mouth_dy - 1`, so a mouth at 3 draws it through the eyes.** On a
  six-row face that renders as a pair of slanted brows and the creature looks cross — which
  is invisible in the ASCII preview and obvious the moment the PNG is enlarged. Seat the
  mouth at 4 and give the organ a seventh row if it has not got one.
- **A SHARED BASE UNDER SEPARATE STEMS READS AS A STOOL, and a widening one reads as a
  POT.** Spicebush is multi-stemmed, which is the one structural fact its silhouette can
  carry; converging its three trunks into a flare gave it three legs and a foot. Three
  trunks straight to the ground say it without either reading. A potted wild shrub is also
  a claim about cultivation, which is the same reason the Seed Shelf's decorative pots are
  deliberately not real species.
- **`_flowerhead.py` is for round organs only.** Pine and horsetail are hand-drawn
  because a conifer and a jointed stem have no curve in them, and forcing either through
  the shared generator produced a lumpy circle pretending to be a tree.
- **Frame 0 is the resting pose**, because that is what `prefers-reduced-motion` freezes
  on. It must read as a complete, dignified sprite on its own: an oak with its acorn
  still on the twig, a mulberry with nothing yet spilled, a clover with three leaflets —
  never a mid-gesture stub and never a state that would claim something untrue.
- **Frame 0 must be ONE CONNECTED PIECE.** Twenty-five sprites once had parts that
  touched nothing — a berry in mid-air beside a leaf, a trunk standing apart from its own
  canopy — and it is invisible while authoring, because parts are a list and the gaps only
  exist in the render. Every fruit, flower and runner needs a stalk that reaches the
  plant. Detached elements *during* a gesture are fine and often the point (flung seeds, a
  falling samara, shed snow), which is why the rule is frame 0 only: at rest a plant is
  one plant. `audit_sprites.py` flood-fills it.
- **`audit_sprites.py` REWRITES the sheets it audits, so never run it beside anything that
  reads them.** Its `stale()` check calls `compile_sprite()` IN PLACE and compares the bytes
  before and after — that is how it detects a stale build, and it means every run genuinely
  rewrites all 162 PNGs even when nothing changed. Run it concurrently with `npm test` and
  `plant-sprites.test.ts` hashes a half-written file:
  `oxalis-stricta: manifest version is stale: expected 'c4def14b' to be 'da39a3ee'`.
  `da39a3ee` is the SHA-1 of the EMPTY STRING, and the message accuses the manifest, which is
  the one thing that is not wrong — the file on disk is fine and the same test passes the
  moment it is run on its own. Run the audit and the suite one after the other, never in
  parallel.
- **`--preview` renders without writing, so always run the plain build before committing.**
  It is entirely possible to tweak a sprite, preview it, and commit the *previous* PNG —
  which happened, and shipped a strawberry two pixels out of place. `npm run verify`
  cannot catch it because it cannot run Python, so `audit_sprites.py` with no arguments
  re-renders every sheet and reports any that were out of date.
- **Every species owns a hue, and the deck spans the whole range.** Thirty-six species
  are foliage-dominant and once sat within 30° of each other — the same green at the same
  muted saturation. They are now spread from yellow-green to blue-green, and because
  thirty-six species across that band land only ~3° apart, each also takes a saturation
  and lightness bias from a repeating three-step pattern, so any two neighbours in hue
  differ on another axis. Two constraints hold it in check: a species' leaves are never
  within 34° of its own flower (a dandelion with yellow-green leaves under a gold mane is
  one warm smudge), and midtone saturation is capped — a pastel highlight at 0.85 is
  pleasant, the same number at half lightness is a neon sign. Species that are drab by
  design stay relatively drab; ragweed being the plainest thing here is the reason
  goldenrod gets blamed for its pollen.
- **The five face colours in `FACE_PALETTE` are shared and stay shared.** They are what
  makes 45 different plants read as one deck rather than 45 unrelated drawings, so a
  recolour pass must never touch them. A species may deliberately author its own face or
  eye shade; nothing may drift into one by accident.
- **The manifest carries each sheet's frame-0 ink box, measured from the assembled art.**
  Same rule as `_face.py`: a part list says what was drawn, not where it ended up once
  gutters and shading had their say. It is what lets a fixed-size frame — the avatar badge —
  size itself to the plant rather than to the empty sky above a seedling. Frame 0 only,
  because a gesture may legitimately fling a seed off the canvas and sizing a portrait around
  that would shrink the plant to make room for a frame nobody is looking at.
- **Frame counts must be in `SUPPORTED_FRAME_COUNTS`**, because `steps()` cannot read a
  CSS custom property, so the count has to resolve to a literal class in `globals.css`.
  The build fails rather than shipping a sheet that would slide instead of snapping.
- **A gesture may only illustrate what the card and the plant actually support.** Nothing
  here may imply a medicinal effect: self-heal mends a notch in its OWN leaf, which is a
  pun on a common name, and never anybody else's. No invented botany, same rule as the
  deck data.

## V0.3 accounts

Backend is Supabase (Postgres + Auth + Storage, all behind Row Level Security), reached
directly from the client SDK. The frontend is still a fully static export on GitHub Pages —
no server we operate ourselves. See `supabase/README.md` for one-time project setup.

- **The reducer is the server too.** `src/lib/herbdex-reducer.ts`'s pure functions
  (`applyDiscovery`, `applyLearned`, `reconcileMastery`, `reconcileResearch`,
  `reconcileAchievements`) are imported unmodified by `supabase/functions/herbdex-action`,
  copied there by `npm run sync:edge-shared` (see `scripts/sync-edge-shared.mjs`). Never
  hand-edit anything under `supabase/functions/_shared/herbdex/` — it is generated, and a
  hand-edit is silently overwritten and drifts from what it's supposed to mirror the next
  time the script runs. Changing any pure module those files depend on
  (`types.ts`, `herbdex-state.ts`, `deck.ts`, `achievements.ts`, `progression.ts`,
  `mastery.ts`, `rng.ts`, `research.ts`, `herbdex-reducer.ts`) means re-running the sync
  script and redeploying the function, or the two silently diverge —
  `src/lib/edge-shared.test.ts` fails the moment a generated file drifts from its source,
  so a forgotten sync surfaces in `npm test` instead of in a rejected deploy.
- **The sync script rewrites relative imports to carry an explicit `.ts`, and must keep
  doing so.** `src/lib` compiles under `moduleResolution: bundler`, which permits
  `from './deck'`; Deno has no extension guessing and rejects the whole bundle with
  `Module not found ".../deck"`. A byte-for-byte copy therefore cannot deploy — this broke
  `supabase functions deploy` once, with 20 bad specifiers across 8 modules and only the
  first one reported. The rewrite belongs in `scripts/sync-edge-shared.mjs`, never in
  `src/lib` (tsconfig does not set `allowImportingTsExtensions`) and never as a hand-edit
  inside `_shared/`, which is regenerated. `edge-shared.test.ts` walks the whole graph from
  the entrypoint and fails on any specifier that would not resolve under Deno.
- **Only mastery and research completion are server-recomputed.** They're the one place a
  client claim can't be taken on faith, because they depend on sighting counts a client
  could otherwise just assert. Discoveries, learned and achievements-from-a-discovery are
  plain RLS-scoped upserts straight from the client (`src/lib/remote-herbdex-storage.ts`) —
  there's nothing to recompute there: the client already derived the transition with the
  same pure reducer, and RLS plus each table's (user_id, entity_id) primary key are the
  actual boundary either way, not which code path performed the write.
- **Sightings are synced too, including photos**, because CLAUDE.md already required
  mastery to be "re-derived by the server from its own sighting records" — that's only true
  if the server can see them. `src/lib/remote-sightings.ts` is the Supabase-backed
  counterpart to `src/lib/sightings.ts`; `src/lib/sightings-store.ts` is the facade that
  picks one or the other based on auth state so call sites (`MySightings.tsx`,
  `HerbdexProvider.tsx`) don't need to know which backend they're bound to. Photos go to
  the private `sighting-photos` Storage bucket, path-scoped to `{user_id}/...` by RLS the
  same way every table is.
- **No `update` policy on any progression or history table**, and every policy on one is
  split into `select`/`insert`/`delete`. This is not a style choice: `for all` silently
  *includes* update, so the original single-policy-per-table version let a signed-in player
  rewrite their own `mastered_at`/`discovered_at`, or rewrite a sighting's `herb_id` after
  the fact — which is exactly the data `herbdex-action` re-derives mastery and research
  from. Splitting the policies is what makes the "write-once, recorded never revoked"
  contract real rather than merely stated in a comment. Every upsert in the app passes
  `ignoreDuplicates: true` (`insert ... on conflict do nothing`), which needs only the
  insert policy — so adding an `update` policy to `discoveries`, `learned`, `mastered`,
  `research_completions`, `unlocked_achievements`, `sightings` or `scans` would reopen the
  hole and buy nothing. **A mutable preference table may explicitly allow owner-scoped
  updates**, with `using` *and* `with check` both pinned to `auth.uid()` — the `with check`
  half is what stops an owner reassigning the row's `user_id` to somebody else. `profiles`
  (0003) is the one such table and holds no value anything is derived from;
  `profile-schema.test.ts` fails if a second table grants an update, or if that one loses
  its `with check`. Verified live by `e2e/supabase.e2e.test.ts`.
- **The live suite must be RERUNNABLE, and the registry is what makes that hard.** A
  `species_packets` row is global, immutable and undeletable by design, so a test that mints
  a fixed species and asserts something about the mint is true exactly once — on the first
  run against a fresh project — and false on every run after. Three tests were written that
  way and all three failed from the second run onwards: one asserted the row's
  `packet_version` equalled the CURRENT `PACKET_VERSION`, which is the OPPOSITE of the
  invariant the registry exists to protect, and two compared an old row's artwork against
  today's generator. Worse, the steering-attack test was passing while exercising nothing: a
  first-mint attack on a species that is already canon takes the reuse branch and never
  reaches the code it describes. So the block now uses TWO kinds of species — a STANDING one
  whose age is the asset (it is the only way to check that an older generator's artwork
  survives a `PACKET_VERSION` bump) and a FRESH fixture per run, `Plantdexia test<stamp>`,
  for the two tests that genuinely need a species Plantdex has never seen. A fixture name is
  coined rather than botanical precisely so the permanent row it leaves cannot be mistaken
  for a claim about a plant.
- **A live fixture that one test writes and others read is a dependency, not a fixture.** One
  real failure used to report as eight: the first test captured `firstSeenAt` into a mutable
  outer variable, so when it failed the variable stayed `undefined` and four later tests
  failed against it with messages about the wrong thing. The standing row is established in
  `beforeAll` now and read as a snapshot, so a failure is one failure.
- **Exactly one live test owns "the deployed function matches this checkout".** The generator
  is copied to `_shared` by `npm run sync:edge-shared` and then has to be DEPLOYED, and
  nothing else in the suite would notice a stale one — every other row it could compare was
  minted by that same older function and agrees with itself. So only the fresh-mint test
  compares stored artwork against `packetRecipe`, and it carries the remedy in its own
  failure message; every other test asserts the claim in its name (eligibility, reuse,
  immutability) in a way that holds whichever generator is deployed. Three tests failing with
  palette diffs is not three bugs, and it should never have read like three.
- **Live verification is `npm run verify:supabase`** — 60 tests, including the cross-user
  attacks. Its first real run found one bug,
  and it was in the suite: the `with check` test seeded Bob's profile row through
  `saveRemoteProfile`, which is bound to the app's singleton client — signed in as Alice — so
  the database refused it exactly as it should. A fixture that needs another user's row must
  write it through that user's own client. Anything a test asserts about RLS is only as true
  as the identity it wrote with. It lives in `e2e/supabase.e2e.test.ts`, runs against a real
  project via `.env.local`, and is deliberately *not* part of `npm test` —
  it needs credentials and writes real rows. It drives the real adapters
  (`createRemoteHerbdexStorage`, `addRemoteSighting`) rather than reimplementing their
  queries, and its cross-user half actively attacks the database as a second signed-in
  user; those tests pass only when Postgres refuses.
- **Sighting ids are `text`, not `uuid`.** The client always generates its own id
  (`sighting_<timestamp>_<random>`, matching the local-storage format) so a sighting keeps
  the same id when later imported into an account. A `uuid` column would reject every one
  of those ids — this bit once already; don't reintroduce it.
- **`HerbdexStorage.load()` is async** (`src/lib/storage.ts`) so one interface covers both
  the local adapter (resolves immediately) and the remote one (a real network round trip).
  Every mutating method on the store still requires `ready` first — before hydration
  resolves there is nothing real to mutate, and acting on the placeholder empty state would
  be silently discarded the instant hydration's own load resolves and replaces it wholesale.
- **`HerbdexStore.reconcile()` replaces the old separate `syncMastery`/`syncResearch`.** One
  call, because the edge function does both together in one round trip. When
  `adapter.reconcile` exists (signed in) its answer is authoritative and the store reloads
  from it rather than trusting a locally computed guess; otherwise (signed out) it runs the
  same reducer locally, exactly as before accounts existed.
- **Local-progress import is a one-time, explicit, additive merge**
  (`src/lib/import-local-progress.ts`), offered once per account via
  `ImportLocalProgressDialog` and never again after that (accepted or skipped) — the
  "offered" flag is keyed by user id, because one global key meant importing into the first
  account on a shared device silently denied the offer to every account after it. A *failed*
  import is the one case that does not spend the offer: `importLocalProgress` reports which
  parts failed and the dialog stays open to retry, since marking it done after a failed
  write would strand that device's progress — never deleted, but no longer reachable from
  the account. It imports
  `mastered`/`research` timestamps directly rather than only re-deriving them from imported
  sightings — deleting a sighting must not retroactively erase mastery earned locally before
  an account existed, same as it never has for ordinary play.
- **`supabase/functions/**` is excluded from this project's `tsconfig.json`/ESLint** — it's
  Deno, a different runtime with different globals (`Deno.serve`, `npm:`/`https:` module
  specifiers). Validate it with `deno check` (or by deploying it) instead.

## The Seed Shelf

Species a player identifies that have no Plantdex card. `/seed-shelf` is a wooden shelf of
procedurally generated seed packets, offered from a scan that found a real plant the deck
does not carry — the state that used to be a dead end.

- **A packet is not a card, and the code cannot confuse them.** Shelf rows live in their own
  store with their own key and the shelf modules import neither `herbdex-reducer` nor
  `progression` — pinned by `seed-shelf.test.ts`. XP is summed over `HerbdexState`
  (`progression.ts`), so a store the reducer cannot see is a store that structurally cannot
  pay. Saving to the shelf awards nothing, and the page says so where somebody reads it.
- **Rows are write-once; the shelf is derived.** One row per SAVE, not per species
  (`0004_seed_shelf.sql`), folded into one entry per species by `mergeFinds`. So there is no
  `encounters` counter to replay, no first-found date a later write could move, and no
  `promoted` flag — which is why this table needs no update policy and `profiles` stays the
  single deliberate exception (`profile-schema.test.ts` enforces that).
- **"Grown into a card" is derived from the collection**, not stored: an entry has grown when
  the deck has a card for its species and that card is in `discoveries`. Claiming therefore
  writes a discovery through the ordinary idempotent `discover()` and touches the shelf not
  at all — no duplicate award is possible, because it is the same call every other entry
  point makes.
- **Identity is taxonomic, never a common name.** Entries key on `normalizeName()`, the
  matcher's own normalised binomial, and `cardFor()` promotes only on `confirmable` — `exact`
  and `genusCard`. `sameGenus` is a relative, and a packet that sprouted into it would write
  something untrue into a collection. Synonyms come from `plant-match.ts`'s checked table;
  nothing here invents one.
- **The future-collection mechanism is four lines and needs no migration.** The shelf stores
  scientific names and the matcher maps scientific names onto cards, so a card printed
  tomorrow makes every shelf holding that species sprout the next time it is read.
- **`discover()` takes an optional `at` for exactly one caller.** A claimed packet is stamped
  with the date the plant was FOUND, months before the card existed; stamping it with today
  would rewrite the player's own history. Every other call omits it.
- **Packets are generated, never authored.** `seed-packet.ts` computes a recipe from the
  species key with the existing seeded RNG (`rng.ts`) — four silhouettes, eleven pixel
  motifs, and a palette drawn entirely from deck tokens. The generator may never read a clock
  or `Math.random()` (`seed-packet.test.ts` fails on either), so the same species draws the
  same bag on any device before anything is stored.
- **A species' packet is MINTED ONCE, GLOBALLY, and is never redrawn.** Determinism alone was
  the first design and it is not enough: it holds only until the generator changes, and then
  the player who saved a species under `PACKET_VERSION` 1 keeps that artwork while everybody
  who saves the SAME species afterwards is handed a version 2 — two shelves, one plant, two
  different bags, and nothing able to notice. So the first time Plantdex meets a species its
  recipe is written into `public.species_packets` (`0005_species_packets.sql`), keyed by
  `species_key`, and every shelf reads that row. The generator is now how a packet is
  CREATED, not what keeps the world consistent afterwards. Precedence lives in one place —
  `resolvePacket()` in `seed-shelf.ts` — and an entry says which it is showing
  (`canonicalPacket`). `species-registry.test.ts` pins both halves.
- **The registry is global and public to read, and holds nothing about a person.** Eight
  columns: the species, its ids, the packet, the version that made it, and `first_seen_at` —
  which records that *Plantdex* met the species on a date and names nobody. No user id, scan,
  photograph, location, confidence or discovery date has anywhere to go. That is what makes a
  `for select using (true)` policy safe, and it is why each player's own first-found date,
  confidence, scan and photo stay in their private `seed_shelf` row.
- **A canonical row may only be created from a SIGNED candidate.** Validation makes the canon's
  shape unforgeable and can never establish correspondence — a well-formed fictional species,
  or a real one wearing another species' GBIF id, passes every check a validator can make. So
  `identify-plant`, the one component that has seen PlantNet's own answer, issues an
  HMAC-SHA-256 attestation over `(canonical name, gbif_id, powo_id)` under a dedicated
  `SPECIES_ATTESTATION_SECRET` — never the service-role key — and `seed-packet` verifies it
  through `crypto.subtle.verify` before inserting. The browser relays an opaque token and
  cannot edit what it says. Both checks are required: the signature proves this deployment
  issued the payload, the field comparison proves the payload describes *the species being
  minted*, and without the second, yesterday's daisy token would authorise anything. The whole
  decision lives in `mintDecision()` so the function and `species-attestation.test.ts` exercise
  the same code.
- **The attestation creates canon; it does not read it.** A species already in the registry is
  returned to anyone who asks, with no token, valid or otherwise. That one rule is why replay
  is a no-op (the second presentation mints nothing) and therefore why there is **no nonce, no
  used-token table and no new persistence** — and why the TTL can be 90 days. A short TTL would
  break the real flow: a signed-out player shelves a plant and signs in weeks later, and the
  IMPORT is what mints it, so the token is stored on the local find and carried across. Unset
  secret fails closed — scanning still works, no new species mints, reuse is unaffected.
- **"Signed in" is not authority to name a species in the canon.** These rows are global,
  public and immutable, so `species-identity.ts` REBUILDS the identity from validated parts
  rather than sanitising what it was sent: `canonicalBinomial` reconstructs `Genus epithet`
  in ASCII Latin (a Cyrillic homoglyph would otherwise mint a second invisible row for a
  species that already has one), the species key is derived from that and is never an input,
  and a malformed `gbif_id`/`powo_id`/`common_name` is dropped rather than costing a real
  plant its row. Every rule is repeated as a CHECK constraint in `0005`, so a future code
  path that forgets the validator still cannot write a malformed canon. What none of it can
  prove is that the species EXISTS or that an identifier belongs to it —
  `identify-plant` returns PlantNet's answer to the browser and persists nothing, so the
  pairing is trusted from an authenticated client. `docs/registry-trust.md` states that
  boundary and names the two ways to close it; `species-identity.test.ts` pins it.
- **The mint may not read a word the caller chose.** `packetRecipe` draws motifs and bands
  from the names it is handed, and the function was handing it the caller's COMMON NAME —
  arbitrary free text — so whoever found a species first could pick the permanent artwork
  everybody else would ever see by calling it "White star heart clover". Server-side
  generation was necessary and not sufficient. The mint now seeds through
  `mintablePacketInput` (species key + rebuilt binomial), which makes a canonical packet
  recomputable by anyone from its key — the property that makes an immutable public row
  auditable rather than merely fixed. Every local preview calls the same helper, or signing
  in would silently change the bag.
- **No client may write the registry, and the only writer is `supabase/functions/seed-packet`.**
  That table has no insert, update or delete policy for any role — a client insert on a global
  table is a cross-user write surface, and one player could otherwise mint a packet for a
  species nobody has found or race to define the artwork everybody else then sees. The function
  requires a signed-in caller (a gate, not a stored identity), re-checks `isShelfEligible`
  server-side, **generates the packet itself and never accepts one from the request**, and
  inserts with `on conflict do nothing` so two simultaneous first sightings both read the one
  row that won. It issues no update anywhere, which is what makes a later generator change
  unable to reach a species anybody has already saved.
- **Account deletion takes the shelf and leaves the registry.** `seed_shelf` is in
  `USER_TABLES`; `species_packets` deliberately is not. A canonical packet is not the property
  of whoever saved the species first, and deleting it with their account would take the
  artwork off every other shelf holding that plant. Pinned in both directions by
  `species-registry.test.ts` and verified live in `e2e/supabase.e2e.test.ts`.
- **Signed out, a shelf shows a locally derived PREVIEW, and says so in the type.**
  `SeedShelfFind.packet` is optional and is only ever a preview; a signed-out device cannot
  mint, because the registry has no anonymous write path. Nothing is lost: the canonical row
  is created when that player signs in and imports, or by whoever saves the species next, and
  the preview is the same artwork unless the generator has moved on since minting.
- **A packet leans on the plant's own SCIENTIFIC name where the name says something** —
  Trifolium gets a clover, *purpureum* bands the bag purple — and is otherwise an arbitrary
  deterministic draw. Common names used to feed the lexicon too and deliberately no longer
  do; see the mint rule above. That is reading a name, not inventing botany, and no packet claims to depict a
  specimen.
- **Any valid species-level plant with no card is eligible, including a close relative of one
  that has a card.** The deck carries *Capsella bursa-pastoris*; *Capsella rubella* is a
  different species and belongs on the shelf. `isShelfEligible` asks only "does Plantdex have a
  *confirmable* card for THIS species" — across the whole catalogue — and never "does something
  like it exist" — the Seed Shelf is
  a broad botanical archive and the deck is curated collectible content, and the variety
  preference that shapes the deck applies to what we proactively curate and showcase, never as
  a restriction on what a player may shelve. Do not change the matcher, the genus-card rules or
  the collection structure to enforce a content preference, and do not pre-generate packets for
  species nobody has found.
- **Nothing on the shelf is a confirmed identification.** It records what an identifier
  suggested from a photograph, carries the same uncertainty the scan did, and says nothing
  about edibility or safety.
- **The shelf works signed out** (localStorage, same rows as the server holds) and is carried
  into an account by the existing local-progress import, which also asks the registry to mint
  whatever species it brought — a minting failure never fails the import. `seed-shelf-store.ts` is the facade
  that picks a backend; a component that reaches past it fails `seed-shelf.test.ts`, the same
  rule `sightings-store.test.ts` enforces after `/journal` once read the wrong store.
- **A board holds exactly as many packets as the grid has columns.** A board is one plank
  drawn under one row, so a longer slice wraps and the plank lands under the second row with
  the first floating above nothing. Three across at every width; the shelf takes a fixed
  maximum width instead, which is also how a real shelf behaves.
- **`shelf-wall` is capped at `wood-700`, and that ceiling is a contrast rule rather than a
  taste one.** The shelf is the one page that prints body text straight onto a wooden ground,
  and `violet-400` — the dimmest shade it uses, on the safety note at the foot — measures
  5.35:1 on `wood-700` and 3.21:1 on `wood-500`. So the wall is built from `wood-700` mixed
  *downward* toward `plum-950`, the lighter half of the ramp stays on the boards and the pots
  where no text sits, and `seed-shelf-decor.test.ts` fails on a lighter shade appearing in
  that block. Its stops are whole pixels with hard edges for the same reason the sprites are:
  a blend of two browns is a smear, and a smear is the one thing that would make this page
  look unlike the rest of the app. The wall is a SIBLING of `main`, not a background on it —
  `main` is a centred column, so a background there paints a stripe — and it stops at the
  page, because a wall running behind the nav and footer is a sitewide theme change made by
  one route.
- **The potted plants are furniture and are drawn as shapes, not species.** They fill the
  empty slots of a part-full board and never take one a packet could use, so the three-across
  invariant above is untouched. Deliberately not recognisable plants: the rule against
  invented botany does not stop at data, and a decorative pot shaped like a real species
  would read as a claim about it on the one page whose whole job is the difference between a
  card and something with no card. `aria-hidden`, no label, no XP, authored on the same pixel
  grid as the packets and painted only from deck tokens.

## Progression is self-declared (TODAY) — and the direction is changing

**Direction, set by the owner on 2026-11-19, NOT ACTIVE.** The decision below was made when nothing
competed. The Field Board ranks players, so the product is moving toward real-world, scan-based
collection, and the rules differ by surface:

- **Competitive discoveries should eventually require in-app camera capture**, with practical anti-cheat
  measures and **server-side reward validation** — validated where the reducer already runs on the server,
  not on a client's say-so.
- **Imported photos stay valid for educational identification.** Looking a plant up is not a find.
- **Personal journal entries may stay self-reported.** A note about a walk is the player's own record.
- **Existing collections, scores and accounts are preserved.** No retroactive revocation, no rescoring.
- **Several camera angles are NOT evidence that somebody was there.** Do not build any rule that treats
  "two or three photographs" as proof of presence; the identifier needs them for accuracy, which is a
  different question.
- **No unnecessary EXIF and no invasive location tracking.** The "no path returns original bytes" rule in
  `prepareImage` stands; any anti-cheat signal must be one that does not require retaining coordinates.
- **Everything ships behind feature flags with a migration strategy**, old and new rules coexisting, the new
  ones inert until switched on.
- **Do not activate, or write code whose outcome depends on, a new competitive rule until the owner has
  reviewed the design.** The first deliverable is a written design for review, not an implementation.
  Reward validation touches the card-awarding path, XP and progression, which belong to the coordinator;
  the Scan and Discoveries lanes consume it and never edit it (`agents/ownership.json`).

What follows is how things work **today** and the reasons the present shortcuts exist. Where it says
"nothing here is meant to verify", read it as the current state, not the destination.

Nothing in Plantdex verifies that anybody went outside, and nothing is meant to (yet). This is
written down because it looks like an oversight and is a decision.

- **Every stage is a claim the player makes.** `DiscoverPanel` records a find from two taps
  and no camera at all. `SIGHTINGS_FOR_MASTERY` is 1 and `photoId` is optional on a
  `Sighting`. So the whole ladder — discovery, mastery, XP, Field Card unlocks, garden
  growth, Field Research — is reachable without ever opening the scanner. Photographing a
  trading card is strictly MORE work than the shortcut already sitting beside it, which is
  the first thing to weigh before building anything to stop it.
- **A false record cheats nobody but its author — WITH ONE EXCEPTION, AND IT IS NEW.**
  There is no public profile, no feed, no followers and no economy; `/profile` is owner-only
  by design. A scan of a card returns a deck species, so `isShelfEligible` is false and the
  global `species_packets` registry cannot be reached from it either. What is at stake is
  one person's own collection meaning what it says, and that caps what is proportionate to
  spend here.
  **THE FIELD BOARD IS THE EXCEPTION AND THIS LINE USED TO DENY IT.** `/leaderboard` ranks
  players against each other, so a false record now moves a number other people can see.
  That does not change the verdict — the board publishes the SAME unchecked records in the
  same words, marked provisional on the page itself — but it changes what the argument
  rests on. What bounds a false record now is structural rather than detective: a species
  pays once by primary key, a journal entry pays once per species, and a daily cap limits
  the rest (`src/lib/leaderboard.ts`). Nothing tries to tell a real find from an invented
  one, because nothing here can.
  **AND THE BOARD IS OPT-IN.** A row in `leaderboard_participants` is the consent; no row
  and the account appears nowhere and is not readable through the standings function at
  all. `/privacy` says so, and `legal.test.ts` fails if the old denial comes back.
- **So the words are what is load-bearing.** Each surface that writes a discovery states
  what it is recording, and `scan-reward.test.ts` fails if either loses it. That is the
  whole mechanism. The scanner shipped without its sentence for long enough that the case
  it exists for is not the dishonest one: a deck owner photographs a card to LOOK THE PLANT
  UP, the identifier answers correctly because it is a picture of the right species, and one
  tap later Plantdex has written down a find nobody made.
- **Do not add a checkbox in front of the confirm button.** `/start` sends a first-time
  visitor here for ONE action (`entry-point.ts`), and a second decision costs that more than
  it buys — while stopping nobody, since the card page's path has no camera in it. Pinned.
- **Do not read EXIF to tell indoors from outdoors.** It would work. It also reverses the
  decision under Performance notes that `prepareImage` has NO path returning original bytes
  and `PreparedImage` has no variant that could carry one — precisely so retaining a
  person's coordinates is unrepresentable rather than merely discouraged. Anti-cheat in a
  single-player game does not buy that back.
- **Detecting the card from the image was considered and rejected.** A photograph of a card
  does carry a strong high-contrast quadrilateral filling the frame, and the canvas is
  already decoded. But a false positive DENIES A REAL FIND, which is worse than the thing it
  prevents, and a leaf against a window frame or a label at a botanical garden produces one.
  The provider is no help either: it returns a name, a score and taxonomy ids, and nothing
  about whether the image is a photograph of a photograph.
- **If this ever does need teeth, the honest lever is the sighting, not the scan.** Two
  photographs of one moment genuinely are one sighting, so a perceptual hash stored per
  sighting is a correct invariant with zero cheaters in the world — it improves the journal
  on its own merits. It buys nothing until `SIGHTINGS_FOR_MASTERY` is raised above 1, and
  that is a progression change with its own consequences.

## The launch loop

The journey a stranger takes from a printed deck to a saved find:
`/start` → scan → identify → save → Plantdex resolves it to a card or a seed packet → says which
→ hands over one next action. `launch-loop.test.ts` asserts the EDGES of that journey rather than
the nodes, because every piece of it had passing tests while the seams were broken.

- **`/start` has ONE dominant action, and the hierarchy is the design.** A QR arrival has
  exactly one sensible next step — point the camera at something growing — so scanning is a
  key and the other two paths are plain text links beneath it. The first version rendered all
  three as full-width blocks of the same shape; shape and size outweigh colour, so the page
  asked a stranger holding a deck to choose between three things instead of telling them what
  to do. `entry-point.test.ts` fails if the secondary branch grows a border or a card shape.
- **`/start` may not promise a find the world might not supply, and may not confuse the two
  kinds of ownership.** It said "every one of the 45 species is a plant you can go and find",
  which depends entirely on where the reader is; and "when you find one, the card becomes
  yours", said to somebody holding that card. The physical card is already theirs — what a
  find unlocks is the DIGITAL entry, and the two are now named separately in one sentence.
- **The bridge and the outcomes are one element.** A "how it works" diagram plus a "what
  happens" panel would be two blocks explaining one idea, and the second reads as a repeat. So
  the two outcomes ARE the picture — a real card thumbnail and a real generated packet, side by
  side — with the SCAN key above them serving as the middle step. Drawn from existing assets
  and unboxed: the heading carries the structure, and a border would only restate it. Both
  columns share one fixed-height art row with `items-end`; letting the taller column set the
  row and asking the other to grow with `flex-1` left the two captions at different heights.
- **`/start` is a printed QR target and grants nothing.** `entry-point.ts` names five trust
  levels that must never collapse — visited a URL, owns a deck, found a plant, verified a
  sighting, mastered a card — and a generic printed code sits at the first. It is a public string
  readable off a photograph of the box, so it can establish that somebody saw a code and nothing
  else. This is structural, not promised: the route is a server component of links that imports
  no store, no reducer and no progression module, and `entry-point.test.ts` reads its source and
  fails if one appears. `docs/qr-ownership.md` plans the per-deck claim token that could
  honestly establish ownership; none of it is built.
- **Both branches of a scan end the same way.** `ScanOutcome` is one component with two cases:
  what Plantdex now holds, the artwork of it, and ONE onward link. Case A had been printing a
  single grey line at the foot of the page and Case B swapping a heading inside the save box —
  neither told a first-time user what had happened to their find. The packet branch is not the
  sad one: 45 species out of a world of them means "no card for this" is the ORDINARY outcome.
- **The outcome must render inside the region the page scrolls to.** The confirmation panel sat
  outside it with the scroll effect watching only `result` and `problem`, so confirming a find —
  the one action a first-time user takes — rendered under a list of candidates, off the bottom of
  a phone, behind the fixed nav, with nothing bringing it into view. The same bug the file already
  records having fixed for the result, one step later in the flow. `confirmed` is a dependency of
  that effect and the panel carries `outcomeRef`; both are pinned.
- **The starter objective is the existing `first-find` achievement, not a new research task.**
  It is already a pure predicate over state, unlocks retroactively and pays a badge rather than
  XP. What was missing is that the scan path — the route a stranger actually takes — called
  `discover()` and threw its answer away, so the moment that teaches "Plantdex rewards going
  outside" was silent there while the card page had celebrated it since the beginning. Do not add
  a Field Research task for this: the only XP tiers are 25 (daily, and a daily may not pay until
  it has been offered) and 250/500, both sized for multi-card challenges, so one would devalue the
  tier `Backyard Collection` sits in AND hand every existing player 250 XP retroactively.
- **Scan is in the primary nav; Seed Shelf is on the Herbdex.** The scanner is the one destination
  that is about where somebody is standing, and it was reachable from three pages and no
  navigation. The shelf was reachable from the Garden and from the moment a packet was saved, so a
  player who shelved something and came back later had no route to it at all — kept, and
  unfindable. Seven nav labels is the ceiling: at 390px each is 53px wide and an eighth truncates.
- **No page may deny the sale while configuration can turn it on.** The landing page carried an
  unconditional "the physical deck is not on sale yet" while `/shop` resolved the same fact from
  `isShopConfigured()`, so the day the owner set the two variables the front page would have
  contradicted the checkout. Third instance of a shape this repo has shipped twice —
  `/terms` denying the shop, `/privacy` denying analytics. `shop.test.ts` guards it.
- **`SCAN_QUOTA_SALT` has no published default.** It fell back to the literal
  `'plantdex-default-salt'`, which made an unset secret both undetectable and equivalent to a salt
  everybody has. The adjacent comment also claimed an unset salt left anonymous buckets "stable
  across days", which was false — the day is already in the hash input. What the salt actually
  buys is that the bucket cannot be COMPUTED from a guessed address. The fallback now derives from
  the service-role key: always present, stable across isolates, not public. Deliberately not
  fail-closed, unlike the attestation secret — that one guards what may be written into a global
  immutable registry, this one guards a rate-limit bucket, and refusing would take identification
  down for everybody.
- **A CUSTOM DOMAIN IS ONE VARIABLE, AND IT MOVES THREE THINGS THAT MUST MOVE TOGETHER.**
  `SITE_DOMAIN` (a bare hostname, SET to `plantdex.online` and live) drops the `/Plantdex-website` base path in
  `next.config.ts`, makes `deploy.yml` write `out/CNAME`, and repoints the live check. Each
  half alone is an outage a green deploy log would not report: the base path left on makes
  every asset, every `next/link` href and both auth redirects 404 from a build that compiled
  and uploaded perfectly; a `CNAME` committed to `public/` takes effect on the NEXT deploy,
  before any DNS exists, and Pages starts redirecting the working github.io URL at a hostname
  that does not resolve — a file with no code in it taking the site down. Hence written after
  the build, never committed. `custom-domain.test.ts` loads the real config under both
  environments rather than regexing its source, and fails if any of the three comes off the
  variable. The fourth step is in a dashboard no test can reach: Supabase's redirect
  allow-list. `auth-redirect.ts` builds from `window.location.origin` so the code follows for
  free, and Supabase then refuses to redirect anywhere unlisted — every page loads and
  password reset and signup confirmation are silently broken. `docs/custom-domain.md` is the
  runbook and the order matters.
- **`check_live_site.py` asserts which Supabase project the deployed bundle points at.** It runs
  automatically after every Pages deploy, and it is the only check that does — `check_live_scan.py`
  takes the expected ref as a hand-typed argument and only runs on `workflow_dispatch`, so it
  passes just as happily if somebody types the test ref. A live site writing into the test project
  is worse than one with no backend, because it looks like it is working.

## Performance notes

Measured on the built export at 390px, not inferred. Numbers here are the reason a change was
or was not made; re-measure before trusting any of them again.

- **`next/link` prefetch WORKS on GitHub Pages, and must stay on.** The export emits 276 RSC
  payload files and prefetch requests them by URL — `/scan/__next._tree.txt`,
  `/scan/__next.scan.__PAGE__.txt` — so a dumb static host serves them with no header
  negotiation. This was nearly "fixed": every page shows 8-13 `net::ERR_ABORTED`, which look
  like failing prefetches and are in fact Next issuing a document prefetch alongside the RSC
  one and dropping the loser. Turning prefetch off in `SiteNav` did remove them, and **doubled
  navigation latency — 103ms median to 212ms**, measured five runs each on a 60ms-latency
  server. Do not disable prefetch to tidy up the network panel.
- **`/herbdex/research` was the heaviest page — 913KB of images, now 273KB.** It renders 79
  card images: 75 chips at 35x56 CSS px and four daily cards at 59x96, and every one of them
  named the 400px grid thumbnail. `loading="lazy"` was already on all of them; the waste was
  resolution, not eagerness, and with `unoptimized` forced there is no lever except a smaller
  file. The chips now name `/cards/chip/*.webp` and the page transfers 273KB (measured at
  390px, DPR 3, on the built export; the layout is byte-for-byte identical — same 79 elements
  at the same rendered sizes). The four dailies deliberately keep `thumb`: they are drawn
  nearly twice as wide, there are only ever a handful, and they are meant to be looked at.
  `/seasons` looks similar and is not: it pulls only 120KB. `/herbdex` carries no CARD art —
  but it is not imageless, and this line used to say it was: it pulls 55 sprite `still` PNGs
  at roughly 1KB each, about 49KB in total. They are CSS backgrounds rather than `<img>`, so
  counting `<img>` elements on that page returns ZERO and is the measurement that produced the
  wrong sentence. Measure transferred bytes by request type, not by element count.
- **Images are `unoptimized` because `output: 'export'` requires it**, so `sizes` and
  `quality` do nothing and whichever file a component names is the file that ships. Three
  variants exist: `/cards/*.webp` at 800px (~62KB), `/cards/thumb/*.webp` at 400px (~21KB) and
  `/cards/chip/*.webp` at 112px (~4KB). Choosing the right one at the call site is the only
  lever there is, which is why it goes through `chipArt()` in `card-art.ts` rather than a path
  spelled out inline.
- **The chip variant is DERIVED, and its file is what gets pinned.** `scripts/build_chips.py`
  (`npm run build:chips`) downscales the shipped 800px fronts, so it needs no print masters —
  which is also the only way to reach the Field Cards, which were never printed and have no PDF
  in `build_deck.py`'s pipeline. The path is computed rather than stored for the same reason: a
  `chip` field would have to be added twice, by two processes, to two files. `card-art.test.ts`
  reads the real directory and fails if a catalogue entry has no chip, if one is not 112px, or
  if the set stops being a fraction of the thumbnails it replaces — a stronger guarantee than a
  data field, which can name a file nobody ever rendered. 112px is measured: the strip draws
  35 CSS px, and 35 x 3 is the most a device pixel ratio of 3 can ask for.
- **IDENTIFICATION FELT BROKEN AND THE SERVER WAS NOT THE PROBLEM.** Timestamps from the
  `verify-plant-id` workflow put three consecutive round trips at **2.2-2.3s each** from a wired
  runner with a tiny image — so the provider call is the bulk of it and is not ours to speed up.
  Everything that WAS ours turned out to be somewhere else: four serialized round trips in front
  of the provider call, the size of the upload, and a UI that changed one word on a button and
  then showed nothing for several seconds. Re-measure before trusting any of these again.
- **`auth.getUser()` and the GLOBAL `claim_scan` ran one after the other for no reason.** The
  global backstop is keyed on the literal bucket `global` and reads no user id, so the two are
  now one `Promise.all`; the PER-CALLER claim genuinely does depend on the answer and stays put.
  Unchanged, and deliberately: the global unit is still spent before the per-caller limit is
  checked, so somebody over their own quota still costs the shared 450 one. That is an
  accounting defect, not a latency one, and fixing it is a migration.
- **The `scan_quota` housekeeping delete was AWAITED on every request**, so every player paid a
  round trip to tidy up rows they will never see. It is started where it was and awaited at the
  end, by which time the provider call has covered it. NOT left floating: an isolate can be
  frozen the moment a response is written, so it is handed to `EdgeRuntime.waitUntil` for the
  paths that return early. `Promise.resolve` is what issues it — a PostgREST builder is a lazy
  thenable, and `deno check` rejects it as a `Promise`.
- **`prepareImage` has TWO profiles because it serves two jobs, and the point is that one did
  not change.** A sighting photo is KEPT and looked at again; a scan photo is transmitted once
  and discarded, and on a mobile uplink it is usually the largest single term in the wait.
  `KEEP_PROFILE` is byte-for-byte what every stored photo already used; `IDENTIFY_PROFILE` is
  1024px/0.75. On REAL field photographs that is **~2x fewer bytes** — 424KB -> 210KB, 362KB ->
  201KB — and the card-art measurement badly understated it, because a camera photo carries far
  more sensor detail than a card front. The default argument is `KEEP_PROFILE`, so a caller that
  forgets cannot silently downgrade somebody's stored photograph.
- **WHETHER A SMALLER UPLOAD COSTS ACCURACY WAS MEASURED, AND THE ANSWER IS NOT A DIRECTION.**
  `identify_web_images.py` takes `SIZES` and puts real Wikimedia photographs through the real
  deployed function at each size. Across three species the TOP CANDIDATE was identical at 1280,
  1024 and 800, and no photograph changed confidence band between 1280 and 1024 — so the matcher
  resolves the same card and the UI says the same words. But the scores moved BOTH WAYS:
  dandelion 0.347 -> 0.440 -> 0.545 and plantain 0.838 -> 0.877 -> 0.886 ROSE as the upload
  shrank, while yarrow 0.305 -> 0.273 -> 0.196 FELL. "Smaller is fine" and "smaller is better"
  are both wrong. At 1024 the worst movement is -0.032; at 800 it is -0.109, a third of that
  photograph's confidence, which is the number the screen shows somebody deciding whether to
  trust a suggestion — so 1024 is where three pictures support stopping, and 800 needs more than
  three before it is worth that.
- **A profile may make the output smaller; nothing may make it a passthrough.** The re-encode is
  what drops EXIF and its GPS, which the app promises in words — so "it is already small
  enough, skip it" is a plausible-looking optimisation that silently retains a camera's
  coordinates. `image-prepare.test.ts` fails on ANY `blob: file` in the module; there are now
  zero, because the fallback that used to justify one is gone.
- **PLANTDEX DOES NOT UPLOAD OR STORE CAMERA LOCATION METADATA, and the exception is
  unrepresentable rather than documented.** `prepareImage` used to return the ORIGINAL BYTES
  when the browser could not decode a format, and that was argued for at length: a note with an
  unrenderable photo beats a note whose photo vanished. The argument was about losing a
  photograph and it quietly traded away something else — a camera original carries EXIF, EXIF
  carries GPS, so the fallback meant knowingly retaining the coordinates of a person and a
  plant, in IndexedDB or in Storage. There is now NO path that returns `file`: `prepareImage`
  either hands back a re-encoded JPEG or throws `UnprocessableImageError`. `PreparedImage` has
  no variant that could carry an original, which is what stops this being a guard each of the
  three callers has to remember.
- **The picker refuses at PICK time, and the storage paths refuse again.** `validatePhoto` is
  pure and cannot answer "can this browser re-encode it", so `PhotoField` probes with the real
  `prepareImage` and discards the result. That is where it costs nothing — somebody learns with
  the picker still open rather than after writing a note. `photo-store` lets the throw through
  so nothing reaches IndexedDB, and `remote-sightings` skips the upload entirely; both keep the
  note, because losing what somebody wrote is a separate harm from refusing a file.
- **HEIC conversion is deliberately NOT a pre-launch dependency.** The refusal is the shipped
  answer for a format the browser cannot read; a real decoder can come later.
- **The status panel reports TWO stages because two are all the code can see.** `prepareImage`
  finishing is a real boundary and `identifyPlant` now reports it through a callback; there is no
  third stage because `fetch` gives no upload-completion signal, and an "Uploading" that flipped
  to "Identifying" on a timer would be a state invented to look busier. It renders INSIDE the
  answer region, so the existing scroll effect brings it into view — without that, the whole wait
  happened at the top of a page the player had already scrolled past.
- **The photograph is on screen before any work starts, and that is the largest perceived win
  here.** An object URL costs no decode and no round trip, where the first visible response to a
  tap used to be the finished answer. Create it OUTSIDE the state updater: React invokes an
  updater twice under StrictMode, so minting it in there makes two and keeps one.
- **The busy bar is determinate and reuses `path-fill`.** `animate-pulse` is one class away and
  is `infinite`, which the Motion section forbids; a bar that moves only when something real
  happened satisfies both rules at once. Pinned by `image-prepare.test.ts`.
- **An `OPTIONS` on mount warms the identifier's ISOLATE, and nothing else.** The first scan of
  a session otherwise arrives at a cold start, while somebody is standing in front of a plant.
  It spends no quota — `identify-plant` answers `OPTIONS` above both `claim_scan` calls — and
  every failure is swallowed, because an optimisation that can break the thing it optimises is
  worse than none.
- **IT DOES NOT PRIME THE LATER CORS PREFLIGHT, though the comment defending it said so** — in
  the code and in the report that shipped it. Measured against a logging server, replaying the
  warm-up and then the real POST: `OPTIONS, OPTIONS` then `OPTIONS, POST`. The warm-up costs TWO
  round trips, because `OPTIONS` is not CORS-safelisted and the browser preflights it; and the
  POST issues its own preflight anyway. The isolate boot is the larger term and is real, so the
  warm-up stays — but an argument that is not true is the thing this file keeps warning about,
  and it was written here twice before anybody measured it.
- **`prepareImage` TRIES TWO DECODERS BEFORE GIVING UP, and the second one is not optional.**
  `createImageBitmap` is absent in Safari before 15 and can simply throw, and `toBlob` can
  return null under memory pressure — and once `scans.ts` refuses to transmit anything it could
  not re-encode, every one of those became a REFUSED scan on a perfectly good JPEG, with a
  message blaming the file's format. Measured across four failure modes. An `<img>` plus an
  object URL recovers all of them, reports the identical oriented dimensions
  (1200x1600 on an EXIF-rotated fixture, matching `createImageBitmap` exactly), and feeds the
  same canvas — so EXIF and its GPS are dropped on both paths equally, and there is no third
  path that could skip it. Only a format the browser genuinely cannot read reaches the refusal,
  which is also what makes the refusal message true. Note `toBlob` returning null still
  refuses: the ENCODE is what strips the metadata, so without it there is nothing safe to
  store, and that is correct rather than a leftover.
- **`track()` call sites are found by counting brackets, not by a regex.** The analytics guard
  matched `/\btrack\(([^;]*?)\);/`, which requires a semicolon straight after the closing
  bracket — so it read `track('x');` in a handler body and silently skipped every call written
  inline in JSX as `onClick={() => track('x')}`, which is most of them. It could also run past
  the real end of a call to some later `);` and then fail on commas in the JSX between, which
  is how it was found: ordinary map/ternary markup tripped a guard that had never actually read
  that component's calls. `trackCallArguments()` in `analytics.test.ts` now balances brackets,
  and a second argument hidden in a JSX handler fails the build.

## Field Cards and the XP reward loop

Nine digital-only cards earned by XP, all nine now drawn (#48-56, transcribed from their
artwork). They close the loop the launch work left open: a find advances Field Research,
research pays XP, XP unlocks a Field Card.

`FieldCardSlot.card` stays OPTIONAL even with the ladder full, and that is not an oversight:
the type describes a slot with an approved threshold and no finished card, which is the state
every one of these passed through and the state a tenth would start in. Nothing about nine
being complete may be baked into a type — `FIELD_CARDS_TOTAL` is the number the UI counts
against.

- **An XP unlock is not a discovery, not ownership, and not mastery.** Those are four
  different facts and `field-cards.test.ts` attacks each separately. `discoveries` means
  "I identified this plant outdoors" — it is what mastery and Field Research derive from and
  the only thing that makes the collection worth anything — so an unlock writes to
  `unlocked-field-cards.ts` and never to it. A Field Card is NOT shelf-eligible, and
  used to be. The argument was that finding a real Purple Coneflower outdoors is a different
  event from being handed its card by a threshold — true, and still enforced where it belongs,
  in the two separate records. But it was IMPLEMENTED as "the matcher only indexes printed
  cards", and that made the scanner tell a player that Witch Hazel is not a card and offer
  them the Seed Shelf — contradicting both `/herbdex/hamamelis-virginiana` and the shelf's own
  "a real species you photographed that has no card yet". The matcher now indexes `CATALOGUE`,
  so `confirmable` means "Plantdex has a card that IS this species" — never "you may read it",
  never "this is worth XP".
- **XP UNLOCK, DISCOVERY and MASTERY are three facts, and the card page had been collapsing
  the first two.** A Field Card fell into the printed deck's undiscovered branch, so a player
  who had EARNED the card was told they had not discovered the plant and should go outdoors
  and find it — the collection's own promise inverted, with the reward hidden behind a card
  back. `xpUnlocked` is now a third way into the full view beside `discovered` and `revealed`.
  It grants READING and writes nothing: no discovery, no mastery, and `discovered` keeps
  exactly the meaning it had. The banner says `FIELD CARD · NOT YET FOUND` so the two are
  never read as one, and the ordinary discover action stays, because finding the plant is a
  separate record that is still unmade.
- **A Field Card below its threshold gets its OWN locked state; reveal cannot open it, but a
  DISCOVERY can.**
  `LockedHerb` tells a player to go and find the plant and names the XP a find pays — both
  right for a printed card, both wrong here, where the gate is XP and a find pays nothing.
  `LockedFieldCard` says what actually opens it. The threshold is checked BEFORE `revealed`:
  `reveals.ts` is the reading escape hatch for a deck somebody bought, and a Field Card is
  earned, so the hatch must not hand one over early. A DISCOVERY IS NOT THAT HATCH, and this
  branch used to refuse it too. `revealed` is a claim backed by nothing — a button saying
  "show me anyway" — while a find is the strongest claim the product recognises, so
  `discovered` now opens a Field Card at any XP. It grants only READING: no XP (awards are
  printed-deck-scoped), no mastery (`tracksMastery` likewise), and critically no entry in
  `unlockedFieldCards` — so finding one plant can never shortcut the next rung of the ladder,
  and the threshold still owns the "New Field Card unlocked" reveal. Once the scanner could
  resolve a Field Card species at all, the old rule meant logging a real find and then being
  told to go and earn XP before you could look at the card for the plant in front of you: the
  collection's promise inverted for the second time in that one file.
- **`applyDiscovery` resolves the id through the CATALOGUE; the AWARD still resolves through
  the printed deck.** The guard was `getPrintedCard`, which refused a Field Card outright as
  a phantom id — making "unlocked by XP" and "found outdoors" impossible to hold at once. The
  award stays `getPrintedCard(herbId)?.xp ?? 0`, so a Field Card credits zero and crossing a
  threshold still cannot fund the next one. That pulled `catalogue.ts` and `field-cards.ts`
  into `PURE_MODULES`; `herbdex-action` imports only `reconcileMastery`/`reconcileResearch`,
  so its deployed behaviour is unchanged and the sync is for consistency, not a redeploy.
- **A number in a button is a promise, and `DiscoverPanel` was breaking it.** It printed
  `herb.xp` — the value on the ARTWORK — so a Field Card offered "+250 XP" for a find that
  credits nothing. It asks `xpForDiscoveries([herb.id])` now, which is the ledger's own rule,
  and says "this one pays no XP; the record is that you found it" when the answer is zero.
  `field-cards.test.ts` fails if the face value comes back.
- **THAT BUG HAD A SECOND HOME, and the fix did not reach it.** `MasteryTrack`'s
  `XP_FOR_STAGE.discovered` read `herb.xp` too, so the track under a discovered Field Card
  promised the artwork's 250 for a stage that credits nothing. Both sites now ask the ledger.
  When a rule is "the number comes from the thing that pays it", fixing one call site is
  fixing an instance, not the rule — grep for the field before calling it done.
- **DISCOVERY IS CATALOGUE-SCOPED; LEARNING AND MASTERY ARE PRINTED-DECK-SCOPED. Both are
  right, they do not meet, and the UI must not pretend otherwise.** `applyDiscovery` resolves
  through `CATALOGUE` because finding a Field Card outdoors is a real find; `applyLearned` and
  `qualifiesForMastery` resolve through the printed deck because `masteryTotals`,
  `KNOWLEDGE_CHECK_POOL`, the achievements, the garden and Field Research every one of them
  count printed cards. So a Field Card can sit at `discovered` and be structurally unable to
  reach `learned` — a real state, not a hypothetical. It shipped as a UI that offered the
  stage anyway: the full three-stage track drawn at "Stage 1 of 3", "Learn this card" as the
  loudest button on the discovery celebration, and a card check that BUILDS AND PASSES
  (`buildKnowledgeCheck` takes the card in hand and its distractors from the printed pool, so
  a Field Card produces four perfectly good questions) — after which `applyLearned` returned
  the SAME STATE OBJECT, the dialog said "Card learned", and nothing had been recorded. The
  check could then be retaken forever. `tracksMastery()` in `mastery.ts` states the scope
  ONCE and the reducer reads it, so a surface that offers a stage and a reducer that refuses
  it can no longer disagree; `MasteryTrack` draws nothing for a card outside it, which is
  also what withholds the check, since that track is the only thing mounting
  `KnowledgeCheck` — pinned as a one-mounter guard in the same shape as
  `AccountDataSection`'s. Server behaviour is unchanged: `tracksMastery` is the
  `getPrintedCard` call that was already there, so `herbdex-action` recomputes exactly what
  it did before and the sync is for consistency, not a redeploy.
- **A Field Card pays no XP, which is what stops the ladder running away.** If one counted,
  crossing a threshold would raise the total and could cross the next. XP resolves ids through
  the printed deck only, so a Field Card in `discoveries`, `learned` or `mastered` is worth
  exactly zero — the same property that makes the Seed Shelf structurally unable to pay.
- **They arrive through `DIGITAL_ONLY_ENTRIES`, and that seam is why it was a four-line
  change.** It was built and tested while empty. Adding four real cards moved no deck count,
  no research supply, no knowledge-check pool and no shelf eligibility: eleven of the twelve
  catalogue tests passed untouched, and the twelfth was the one asserting the array was empty.
- **`COLLECTIONS` gains a digital entry; `PRINTED_COLLECTIONS` stays at one.** The rule that
  nothing may claim a second collection exists is about a second DECK. `collectionOf()` falls
  back to Collection 01 for a card declaring nothing, so a Field Card must declare
  `field-cards` or it silently joins the physical deck. `collection.test.ts` now asserts the
  printed set rather than the whole list, which is what it always meant.
- **Unlock is DERIVED from XP; the record is a ratchet.** `slotsUnlockedAt(xp)` is the truth,
  needs no persistence, and survives a reload or a new device for free because XP is already
  synced — so there is no server table and no migration. The local record exists for two
  things a pure function cannot do: fire the reveal once, and guarantee that a future XP
  formula change can never take a card back. `resolveUnlocked()` returns DERIVED ∪ RECORDED.
- **"New Field Card unlocked" means the crossing that JUST happened, and nothing else.** The
  store REPLACES `justUnlocked` on each crossing rather than appending to it: a player who
  passes 600 and then 1,200 XP in one sitting must see Cattail announced, not Coneflower
  announced a second time beside it — and appending also meant the banner grew all session and
  no card ever stopped being new. Crossing two thresholds on one XP gain is ONE event and
  correctly announces both. Everything else the player holds sits in the quiet `Unlocked` row
  at the foot of the panel, which says only that they own it; a card announced above is skipped
  there so it is never shown twice, and rejoins the row on the next load — which is exactly
  when it stops being news. That row is also the whole of the 9/9 treatment: at nine the panel
  is SHORTER than it is mid-progress, because a player who has finished it came to the page for
  the research below. `unlocked-field-cards.test.ts` reads the reveal off the state a component
  would render, not off `recordUnlocks`'s return value — which was only ever the fresh slots,
  so it could not have caught this.
- **The unlock record is keyed by ACCOUNT, not by browser.** The ratchet deliberately grants
  cards the current XP does not, so one global key handed the first player's unlocks to every
  account that signed in on that device afterwards — 2/9 on a brand-new account with no XP.
  Third instance of a shape this repo has shipped: the local-import offer was keyed globally
  and silently denied itself to every account after the first. A signed-out device gets the
  `device` scope, which is right rather than a fallback — signed out, the XP is local too, so
  the derived half and the recorded half describe the same player. `resolveUnlocked` takes the
  record as a REQUIRED argument for the same reason: a caller that forgot one would read the
  signed-out scope while somebody was signed in, and be wrong in the direction of granting
  cards. Account deletion's `plantdex.` prefix sweep already takes every scope.
- **THE CROSSING IS RECORDED WHERE IT HAPPENS, NOT WHERE IT IS DISPLAYED.** `recordUnlocks`
  ran in a mount effect inside `FieldCardReward`, which is mounted on exactly one route — so
  a threshold was only ever written down when a player opened /herbdex/research. Cross 600 XP
  by confirming a find on the scan screen and nothing happened: no `xp_card_unlocked` event,
  and the reveal sat queued until the next visit, where it then announced a card earned days
  earlier as though it had just been won. The most celebratory moment in the product fired on
  the one page a player had no particular reason to open. It lives in `HerbdexProvider` now,
  which wraps every page and already owns the derived XP, so it sees every crossing however
  it was caused. It still grants nothing — the store touches neither `discoveries` nor
  `mastered` — and the one-time reveal is unchanged, because `recordUnlocks` is write-once and
  the panel still READS `justUnlocked` rather than computing it. Exactly one writer: a guard
  in `unlocked-field-cards.test.ts` fails if the panel records again as well.
- **Two XP gains in quick succession are two events, and the panel shows the latest.** Traced
  on a real page load: hydration records slots 1-3, then `reconcileResearch` completes a task
  9ms later and records slot 4, so `justUnlocked` ends as `[4]` and the other three sit in the
  quiet `Unlocked` row. That is "replace, never append" behaving correctly, not a lost
  announcement — worth knowing before reading it as a bug.
- **The countdown, the recent finds and the completion percentage were each stranded on one
  route.** `FieldCardReward` had a full "N XP to go" readout on /herbdex/research;
  `RecentFinds` was mounted only by `ProfileView`; `ProgressHeader` computed `collectionPct`
  and spent it entirely on a bar width and an `aria-label` while /profile printed the same
  number in a ring. All three now also appear on /herbdex, which is where a returning player
  lands. Every one REUSES its existing component or data function — `fieldCardProgress`,
  `RecentFinds`, `recentFinds()` — rather than restating a threshold or a rule; the Herbdex
  copy is a signpost (one line, a hairline bar) and the research page keeps the full reward.
- **ONE TRACK ON THE GENERAL SURFACES; THE DETAIL STAYS ON FIELD RESEARCH.** Levels and Field
  Cards are funded by the same XP, so drawing them as two stacked meters told a player there
  were two systems when exactly one number is going up. `/herbdex` and `/profile` now carry the
  thresholds as MARKERS ON THE LEVEL BAR — `progression-track.ts` composes `field-cards.ts` and
  `progression.ts` without either importing the other, so nothing restates a threshold — and
  the standalone "Next Field Card" box is gone. `/herbdex/research` is untouched and remains the
  dedicated page: held/9, the next card named, the detailed countdown, the unlock reveal and the
  unlocked thumbnails. The profile keeps the count, the thumbnails and the "earned with XP, not
  found outdoors" line, and loses only the duplicate countdown the bar above now carries.
- **`XpMilestones` is a SIBLING of the bar, never a child.** Both bars clip their fill with
  `overflow-hidden`, and the first five Field Cards sit EXACTLY on a level-up — at the far right
  edge, where a nested marker is cut in half by the rounding that makes a bar look like a bar.
  A diamond and not a tick, deliberately: a checkmark means "task complete", and these are
  reward thresholds on a road. `aria-hidden`, because the line underneath says in words what
  the shapes say, and "diamond, diamond" teaches a screen reader nothing.
- **At most ONE marker falls in any level band, and that is measured rather than assumed.**
  Levels sit at 0/250/600/1200/2200/3600/5500/8000/10000/12500/15000 and cards at
  600/1200/2200/3600/5500/7000/8750/11000/14000, so the first five coincide with a level-up and
  the last four sit alone mid-band. Crowding is therefore not a risk to design around — but
  `milestonesInLevel` returns a LIST, because that is a property of two ladders free to move,
  not a promise either makes, and a test sweeps every band and fails if a second ever lands.
- **The band range is exclusive at the floor, inclusive at the ceiling.** A threshold sitting
  on the floor was crossed to GET here; pinning it to the left edge of a fresh bar re-announces
  a reward on the very screen that just announced it.
- **I CALLED A REACHABLE STATE UNREACHABLE, and a screenshot caught it.** Reasoning only about
  which thresholds fall INSIDE a band, I concluded the "level first" subtext could never occur,
  wrote that in a comment, and had the test construct a fake `Progress` for it. It missed the
  ordinary case where the band's card is already EARNED and the next is a band away: past 8,750
  the next card is 11,000 while the next level is 10,000. A sweep of every XP total finds 160
  that produce it — including **0**, where a new player is 250 from Level 2 and 600 from their
  first card, so it is the first line anyone ever reads. Which states are reachable is a
  measurement, not a deduction from the thresholds; the test sweeps the ladder now and fails if
  any of the four sentences has no reachable XP total.
- **The profile says what you HOLD; the research page says what is coming.** `FieldCardsHeld`
  is a strip, not a section: a count, the chips of the cards whose artwork exists, and one
  line naming what an unlock is. It shows held cards only and never the locked ones — a row of
  nine slots with two filled is a page telling somebody what they have not got, and
  `FieldCardReward` is the place that legitimately shows the gap.

- **The scanner reports research, it does not recompute it.** `HerbdexProvider` publishes the
  outcome reconciliation actually recorded (`lastResearch`, stamped with a time), and
  `ScanResearchFeedback` reads it. Signed in, that authority is the server. A second
  implementation of "did this complete" would be free to disagree with the first, and the one
  on screen would be the wrong one. PROGRESS is derived, which is safe — it is the same pure
  `progressForTask` the page renders from, not a second rule.
- **Research feedback sits BELOW the onward link.** Placed above, its own "View Field
  Research" link became the first thing in the panel and opening the card you just collected
  was pushed under a secondary action. One obvious next step; research is the reason to come
  back, not the thing to do now. Capped at three rows, completions first, and silent when
  nothing moved.
- **`generateStaticParams` reads `CATALOGUE`, not `PRINTED_CARDS`.** It read the deck, so no
  page existed for a Field Card and the reward panel's "View card" link 404'd. Caught by
  following the link in a browser; every unit test passed. `field-cards.test.ts` now asserts
  every Field Card is in `CATALOGUE`, which is what the route generates from.
- **Printed errors on Field Card artwork are transcribed, not corrected.** #49 prints
  "Hemeostatic", #50 "Campestrol", #51 "caryophyllene" unprefixed. `FIELD_CARD_ISSUES` states
  each correction; the transcription stays as printed, same contract as `KNOWN_CARD_ISSUES`.
- **A slot with a threshold and no card is a real state, and the UI still handles it.** All
  nine are drawn today, so nothing renders that branch — but it is kept rather than deleted,
  because a tenth slot would start there and the handling is what stops the alternative:
  inventing botanical data for an unfinished card, which is the one thing this file may never
  do. The UI says "Field Card 7" rather than naming a species nobody has drawn.

## Motion

Four one-shot moments, and the rule they share: an effect that repeats forever is ambient
motion, which this app does not use. Every one below is `1` or `2` iterations, never
`infinite`, and every one is listed explicitly in the `prefers-reduced-motion` block rather
than left to the global 0.01ms collapse — "it happens to end in the right place" stops being
true the moment a keyframe is edited.

- **The Field Card bar now uses `path-fill`**, the same 800ms width transition as the mastery
  track and every profile meter. It was the one progress bar in the app with no transition at
  all, which is a strange property for the bar whose entire job is showing a threshold being
  approached.
- **`stage-grow` crossfades a garden stage change**, keyed on the stage so React mounts a new
  element and it plays once, at the moment the plant actually grows. Fade plus a two-pixel
  rise, never a scale: the sprites are pixel art on a shared ground line, and scaling one
  would blur it and lift it off the soil.
  **IT SHIPPED UNCONDITIONAL, AND THE COMMENT DEFENDING IT WAS ARGUING THE WRONG POINT.** The
  class was written straight onto the span, and the note above it said the animation never
  fires "on an ordinary re-render of a plant that has not moved" — true, and beside the point,
  because nobody re-renders the Garden, they NAVIGATE to it, and a navigation is a mount. So
  all 45 plants crossfaded every single time the page opened, which does not read as 45
  celebrations; it reads as a page transition, and the one real event was invisible inside it.
  A one-shot effect is only a moment if something gates it, and the gate has to answer "did
  this plant move since we last SHOWED it to you", which no render can answer on its own.
- **`pip-ready` announces a plantable Seed Shelf packet twice and stops.** The gold readiness
  dot was entirely static, so a shelf gave no hint that one of its packets had changed.
- **Common rarity has NO aura, and that is what makes the other tiers mean anything.** Every
  tier used to glow, so the grid was a field of lit rectangles and rarity read as "some are
  slightly brighter". Common is 21 of the 45 cards — the baseline the others are measured
  against. Uncommon keeps 1 layer, Rare and Epic 2.
  **`concealedAuraLayers` nearly broke on this.** It was defined as
  `RARITY_AURA_LAYERS[size].Common`, borrowing Common's geometry because it happened to be the
  gentlest — so emptying Common would have silently stripped the aura from every UNDISCOVERED
  card in the grid, which is most of them for most players, and nothing would have failed. The
  concealed layers are spelled out separately now: two decisions that shared a number, and
  sharing it made them look like one.

## Field Research is retired (2026-12-14)

The screen is gone and the engine now records nothing new. `RESEARCH_RETIRED` (`src/lib/research.ts`) makes
`reconcileResearch` return the same state, so no new XP, achievement or Field Board point can come from a
challenge, on the client and in `herbdex-action` (the reducer is the server). Migration 0027 repeats it in
Postgres. **Nothing earned is revoked or rescored**: recorded completions keep their XP, their 100 board
points and the achievements they unlocked, so the sections above that describe research paying XP describe
the engine as it was and as it still reads old records. See `docs/field-card-access.md`; Field Cards still
unlock from XP and are announced on the Collection page by `FieldCardAccess`.

## The Field Board

`/leaderboard` ranks players on field work: species found, Field Journal entries written,
Field Research challenges completed. It is the FIRST public surface in this product, and
every rule below exists because of that.

- **No table in the schema holds a score, and that is the security model.** A standing is
  computed at read time by `leaderboard_standings()` (migration 0011) from `discoveries`,
  `sightings` and `research_completions` — tables that already have no update policy and
  already enforce one row per (user, species) by primary key. There is no statement in this
  schema, callable by anybody, that raises a score. Do not add a cached `points` column:
  it is the same column `profile-schema.test.ts` bans from `profiles`, for the same reason,
  and `leaderboard-schema.test.ts` bans it here.
- **Derived scoring is stronger than idempotent awards, and that is why there is no ledger.**
  Every anti-farming rule falls out of set membership rather than being enforced. A repeat
  find adds nothing because `discoveries` has one row per species. An edit adds nothing
  because the score counts SPECIES with a qualifying entry, not entries. Delete-and-relog
  adds nothing because the set is the same size afterwards. There is no award to replay
  because nothing is awarded.
- **`leaderboard.ts` is the client's MIRROR of the SQL, and nothing syncs them.** Unlike
  `herbdex-reducer.ts`, which `npm run sync:edge-shared` copies verbatim, this one is
  hand-written SQL beside hand-written TypeScript. `leaderboard-schema.test.ts` reads every
  number back out of the migration and compares it with the constant it came from — a drift
  would have the save panel say "+15" while the board disagrees.
- **Every point is PROVISIONAL and the page says so above the table.** Plantdex verifies
  nothing (see "Progression is self-declared"), so a "verified" score would be a claim this
  product cannot make. `PROVISIONAL` is in the type so a verified tier has to be built and
  named rather than assumed. `photoBackedEntries` is reported beside the score and never
  folded into it: a photograph is better evidence than a tap and still not proof.
- **The board is opt-in, and the row IS the consent.** `leaderboard_participants` holds
  exactly one decision — list me, in this region. No row, no listing, and nothing about the
  account is readable through the standings function. It has no update policy, like every
  table but `profiles`: changing region is a delete and an insert.
- **What is published is exhaustive and small:** a display name the player chose, a
  launched region id at state scale, and counts. Never `sightings.region` (free text that
  could name a patch), never notes, photographs, dates, herb ids or scans. The return
  signature of the function is pinned by a test for exactly that reason.
- **The daily cap is the only thing in the app that names a UTC day.** It has to be a window
  everybody on one board shares, and a player must not be able to widen it by changing the
  clock on their phone. It is written with `getUTCDate()` rather than
  `toISOString().slice(0, 10)` so a reader can tell the choice from the mistake, and
  `local-date.test.ts` stays absolute.
- **Daily Field Research tasks pay XP, not board points.** A daily is a 25 XP nudge; paying
  100 board points for one would make the board a measure of how often somebody opened the
  app. The regional QUEST BOARD pays nothing at all and cannot — it is a seeded client-side
  lens with no completion record, and making it scorable would mean a client asserting one.

- **"Your points" and the board's points are ONE metric, and the page shows one figure.** Once a
  player is listed, `ownDisplay()` (`board-view.ts`) returns the standings function's own row, so the
  points line and the rank strip cannot disagree; before that the figure is counted on the device and
  says so. A device-versus-board difference is reported, never hidden: the board counts only records
  synced to the account. Both sides pay 50 / 15 / 100, and `e2e/leaderboard.e2e.test.ts` requires the
  server's number to equal `scoreFromRecords` over the same records.
- **Other players' avatars, frames and titles are NOT published, and the page renders them only if the
  standings function ever returns them.** Showing a collection is a different disclosure from joining the
  board, so it needs its own opt-in, server-side verification and a deliberate edit to the pinned
  signature test. The proposal is `docs/leaderboard-showcase-proposal.md`; none of it is built. The podium
  sprites are decorative, chosen by place, and are never a player's avatar.
- **The live board test refuses production.** `e2e/leaderboard.e2e.test.ts` throws if the URL contains the
  production ref and is skipped without credentials; `leaderboard-e2e-guard.test.ts` keeps its column list
  equal to the SQL and fails if it ever holds a service-role key. Release steps live in
  `docs/leaderboard-production-checklist.md`.

## Analytics, deletion and export

- **`track()` takes an event name and has no second parameter.** That is the privacy
  guarantee, not the forbidden-key list it replaced: a list can only fail the build *after*
  somebody has written the line that attaches a user id, whereas a one-parameter function
  makes the line impossible to write. Do not add a props argument. `analytics.test.ts` reads
  the signature and fails if it grows one.
- **It is also the plan decision.** Plausible's custom properties are Business-tier; below
  that a `props` payload is accepted by the API and then never displayed — the data leaves
  the browser and the breakdown silently is not there. Nothing is lost by sending none: every
  plant profile is its own URL, so the ordinary page report already splits plant events by
  species (and therefore by card number and habitat). Dimensions the path cannot imply live
  in the event name instead. See `docs/analytics.md`.
- **Every custom event must exist as a GOAL in the Plausible dashboard**, or it records
  nothing visible. `PLAUSIBLE_GOALS` is the list to work from, and a test keeps it equal to
  every event but `pageview`.
- **Analytics hangs off the provider, not off buttons.** Discovery is measured in
  `HerbdexProvider` because every entry point goes through one function and `awarded` is
  false on a repeat — so a component cannot report a discovery that did not happen.
- **`checkout_started` fires on `pointerdown` as well as `click`.** It is the only outbound
  navigation in the app; the four `deck_cta_*` links are client-side route changes that never
  unload the page. Fired only on click, the beacon races the unload and the most important
  number in the funnel is lost some of the time. Deliberately not `preventDefault` plus a
  callback: a blocked script would then strand a buyer on the product page.
- **Two analytics bugs were silent, and both are pinned by regression tests.** The queue shim
  must live in `track()` and not in a `<Script>` — a mount effect runs before an
  `afterInteractive` script, so `herbdex_opened` and `garden_opened` recorded zero. And the
  tag's id must not be `plausible`: an element's `id` becomes a property of `window`, so
  `window.plausible` was an HTMLScriptElement and every call threw into the catch.
- **The privacy page and the analytics code are checked against each other in both
  directions** (`legal.test.ts`). The page promises each action "carries no attached data";
  the test asserts that sentence *and* the one-parameter signature. Neither can drift alone.
- **Account deletion order is photos → rows → auth user → local state, and must stay that
  way.** Nothing in Postgres connects `storage.objects` to `auth.users`, and the delete
  policy compares `auth.uid()` to the folder name — so deleting the user first leaves
  photographs permanently unreachable. Rows are deleted explicitly rather than left to the
  cascade, so a failed `deleteUser` leaves an emptied account a retry can finish.
- **The delete function reads no request body.** Identity comes from `auth.getUser()` under
  the caller's own token; the service-role client that follows bypasses RLS, so RLS is *not*
  the boundary here and a forged `userId` must have nothing to attach to.
- **Local data is cleared only after the server confirms.** A failure leaves the dialog open
  and says plainly that nothing was deleted — never strand a device's progress on a failed
  delete, same rule as the import dialog.
- **The export throws rather than returning a partial file.** Somebody who exports and then
  deletes has one copy; a truncated file presented as complete is worse than a failed one.
  XP and level are absent because they are derived — printing them would put a number in a
  document people read as a copy of the database.

## Player profile

`/profile` is the collectible identity page — a field-naturalist card assembled from records
the game already holds, plus seven chosen settings. Owner-only: no public profiles,
followers, comments or feed. The one thing it can feed outward is the display name, which
the opt-in Field Board publishes — see "The Field Board" below; the page itself stays
private and prints no standing.

- **The profile row holds only choices, and no numbers.** Seven fields: a display name and
  six ids (`src/lib/player-profile.ts`). Level, XP, counts, completion, achievements earned,
  habitat standings, recent finds and the garden strip are all derived on read by
  `profile-stats.ts`, exactly as XP always has been — a cached progression column here would
  be a number a client could assert, and there is deliberately none to assert.
  `profile-schema.test.ts` reads the migration's column list and fails if one appears.
- **Selections are validated on read, not on write.** `resolveProfile()` drops any avatar,
  sidekick, featured card, frame, title or pinned achievement the current collection does
  not support, and falls back rather than erroring. The row is client-written under RLS, so
  a player could name a plant they have not discovered; that is cosmetic, private and pays
  no XP, so it does not warrant server recomputation — but the page must never *render* a
  locked sprite as earned, and read-time validation is also what makes a stale id from an
  older build degrade quietly instead of breaking a page somebody is reading.
- **Frames and titles are pure predicates of `HerbdexState`** (`field-frames.ts`,
  `field-titles.ts`, sharing `cosmetics.ts`), like achievements — so unlock state is never
  stored and a cosmetic added later unlocks retroactively. Each carries a `condition`
  sentence, which is what the cabinet prints; restating a threshold in the UI would let it
  promise one thing while the code checked another. `field-frames.ts` reuses the
  achievements' own predicates rather than repeating their numbers.
- **Habitat Specialist privileges no habitat.** Five species sharing any one primary habitat
  earns it, and the qualifying habitat is resolved at render time for the label. Its
  tie-break is deterministic (highest count, then `HABITATS` order) because discoveries are
  an object — "whichever came first" would change between a reload, a sync and the server.
  Every "best" or "most recent" in `profile-stats.ts` ends in the same kind of fixed
  tie-break for the same reason.
- **The sidekick is not a pet.** Its sprite is drawn at `stageForState()`, the same
  mastery→growth mapping the Garden uses, so it grows only by that card being learned and
  mastered. No clock, no feeding, no timers, no state of its own — `garden.ts`'s rule
  applied to one plant.
- **`/profile` carries no `SafetyNotice` and no `DeckCta`.** It discusses no ingestion,
  preparation, identification or medicinal tradition, and a notice repeated onto a page that
  raises no such risk is how the notices on pages that *do* stop being read. That holds after
  the account blocks moved in: an email address and a delete button raise none of those
  either. The four CTA placements stay a fixed, tested set.
- **The profile owns the account; `/account` is only the sign-in door.** Identity ("signed in
  as" + sign out) and `AccountDataSection` (download + delete) live at the foot of `/profile`
  and *nowhere else* — `legal.test.ts` fails if `AccountDataSection` gains a second caller.
  An irreversible action offered in two places is one somebody meets twice and trusts less
  each time, and two copies drift until one is the stale warning. `/account` keeps the auth
  forms and `ImportLocalProgressDialog`, which must stay there: its effect fires on `userId`
  and a player who has just signed in lands on that page, so it is the only place the
  local-progress offer reliably appears. `/privacy` names where deletion lives, and
  `legal.test.ts` fails if it still points at the account page.
- **The sitewide badge is the avatar, resolved through `resolveProfile`.** It cannot show a
  plant that was never discovered or a frame that was never earned, because it inherits the
  page's own validation rather than repeating it, and it falls back to the email initial
  rather than ever rendering an empty circle. Its sprite is `frozen`: the badge is on every
  page, and frame 0 is authored as a complete resting pose precisely so it can be held.
- **The badge frames the PLANT, not the canvas it was drawn on.** Every stage is drawn on one
  fixed cell against a shared ground line, so a seedling uses under half of it and an adult
  four fifths — which at 36px meant a sprout was about twelve pixels of green floating low in
  the circle, reading as a broken avatar rather than as a young plant. `contentFit`
  (`plant-sprites.ts`) scales and re-centres each sprite by the ink box `build_sprites.py`
  measured for it, so every stage of every species reaches the same share of the badge. It
  changes nothing else: the badge still shows whichever sprite `stageForState` chose, so the
  avatar grows sprout → growing → flowering with the card it was set to, and there is
  deliberately no per-stage avatar to pick. The larger avatars keep the authored composition,
  ground line and all — they have the room.
- **`FRAME_FILL` is measured, not chosen by eye.** 0.74 is the largest share at which not one
  of the 162 sheets loses a pixel to the badge's circle; 0.82 costs twelve of them a leaf
  tip. The count was 135 when that was first written — 45 species x 3 stages — and the nine
  Field Cards took it to 54 x 3 without the fill needing to move. `audit_sprites.py`
  re-measures it against the real art — `npm run verify` cannot, since the cropping only
  happens in a browser — so a plant redrawn wider, or a fill raised without re-measuring,
  fails the audit instead of shipping cropped, and it passes clean at 162 today.
- **Signing in seeds the account profile from the device; it never overwrites and never
  clears.** A signed-in save writes the account only, so on a shared device signing in does
  not repaint the signed-out identity — the same reasoning that keys the collection import
  offer per user id.
- **The privacy page and the profile are checked against each other.** `/privacy` used to
  say the application had "no username, display name, avatar … or profile of any kind";
  `legal.test.ts` now fails if that denial returns while `/profile` exists, and if the page
  stops disclosing what the profile stores. Same guard shape as `/shop` ↔ `/terms`.
- **Export and deletion must name the same set.** `account-security.test.ts` compares the
  tables `export-account-data.ts` reads against `USER_TABLES` in the delete function in both
  directions, and checks the browser keys too — a table added to one and forgotten in the
  other is how a "deleted" account keeps a row.

## Identification: the card, the plant, and how sure we are

Three facts, and every bug this system has had was two of them being treated as one. See
`docs/identification.md` for the runbook.

- **A CARD IS NOT A TAXON.** `herbId` answers "which card did this qualify for";
  `observedTaxon` answers "what was this plant". The Goldenrod card's binomial is *Solidago
  canadensis* and an observation of *Solidago altissima* legitimately qualifies for it — and
  before `observedTaxon` existed, that observation was RECORDED as `solidago-canadensis` and
  the real name survived nowhere the player could see. The card had become the record of the
  plant. `eligibility` is the third: WHY it qualified (`exact`, `genusCard`, `acceptedGroup`,
  `legacyGenus`), which is what stops "a card matched" being read as "the species is settled".
- **`discoveries` IS CARD-LEVEL AND STAYS CARD-LEVEL. EVIDENCE LIVES ON THE SIGHTING AND THE
  SCAN.** A discovery asserts exactly one thing: *this Plantdex card is unlocked for this
  player*. It is `{herbId: timestamp}` and it carries no taxon, no rank, no eligibility, no
  confidence and no provider — DELIBERATELY, not as an omission waiting to be filled in.
  - It is what XP, mastery, Field Research, the garden, the achievements and the collection
    percentage all count, and every one of those counts CARDS. A confidence column here would
    be a value those systems could start reading, which is how a card-level record quietly
    becomes a second, weaker species claim.
  - It is reachable without any identifier at all — `DiscoverPanel` records a find from two
    taps and no camera (see "Progression is self-declared"). A taxon field on a discovery
    would therefore be null for the majority of real rows and present for the rest, and a
    field that means "we happened to come in through the scanner" is not evidence.
  - The evidence exists and is already stored, one layer down. `sightings` holds the
    observation — provider string, identity, key, rank, eligibility, species confidence,
    provider — and `scans` holds the provider's leading candidate beside the one the player
    selected. A card in the collection is a claim about the COLLECTION; what the plant was,
    and how sure anyone is, is a question for the sighting that produced it.
  - So: **do not add confidence or taxonomic columns to `discoveries`.** If a surface needs
    to say how a card was earned, it reads the sightings for that `herbId` — where the answer
    already is, with its provenance attached.
- **`normalizeName` IS A LOOKUP KEY AND MUST NEVER BECOME THE RECORD.** It drops authorship,
  folds synonymous section names onto one key, and its rules are free to change — so a column
  derived from it would silently rewrite history the next time they moved.
  `observed_taxon_provider_name` is the provider's string exactly as returned. The same reason
  `scans.top_scientific_name` is untouched.
- **THE IDENTITY AND THE KEY ARE TWO REPRESENTATIONS, AND REBUILDING ONE FROM THE OTHER
  INVENTED NAMES.** `displayName` used to be rebuilt from the normalised key — which exists to
  find cards, so it drops the hybrid sign and every infraspecific rank. That wrote
  `Mentha piperita` and `Quercus leana` into the record. NEITHER IS A NAME: dropping a hybrid
  sign does not generalise a name, it invents a species, in an app whose subject is telling
  plants apart. `taxon-name.ts` parses the RAW string into the identity — authorship dropped,
  everything that narrows the name kept — and `normalizeName` is untouched and still builds the
  key. Both are stored, because the key is also the REASON a card was reached, and recomputing
  it later would answer with that day's normaliser rules rather than the observation's.
- **ASCII `x` IS A HYBRID SIGN ONLY AS A WHOLE WORD.** `Quercus xalapensis` is a real species,
  so reading a glued `x` as a sign would invent a hybrid — the same failure as dropping one,
  pointing the other way. The U+00D7 glyph is unambiguous and is read glued or free. Write both
  glyphs as escapes in source: `no-emoji.test.ts` sweeps a range that includes U+2715.
- **AN UNHANDLED RANK MARKER IS `unknown`, NEVER `species`.** `taxonRank` read the key, so
  `Plantago major subsp. intermedia` reported `species` — a subspecies silently promoted, and
  a confident species-level confidence for a name that never claimed one. Ranks now come from
  the provider's own words. Above the species (`genus`, `subgenus`, `section`, `subsection`,
  `series`) nothing resolves which species; at or below it (`species`, `subspecies`, `variety`,
  `form`) all four DO, so refusing them would be the mirror bug — throwing away a more precise
  identification for being unusual. A qualifier the parser does not know (`agg.`, `convar.`,
  `grex`, a bare third epithet) lands on `unknown` and stays visible in the display name.
  `f.` is *forma* after an epithet and *filius* after a name, so it is a rank only when a
  lowercase epithet follows.
- **A CONFIRMED SCAN WRITES THREE RECORDS AND THEY ARE NOT THE SAME FACT.** `discoveries` holds
  the CARD; `sightings` holds the OBSERVATION; `scans` holds the provider's TOP candidate and,
  separately, the one the player SELECTED. The scan path used to write only the first, so the
  taxon reached none of the columns that exist for it — and `confirmScan` had NO CALLER AT ALL
  while its own doc said "what the UI calls after an explicit tap". The sighting goes through
  `sightings-store.ts`, so signed out is the same call writing localStorage; it does not master
  the card by itself, because `qualifiesForMastery` still requires `learned`. A failed journal
  write never fails the confirm — the discovery is already recorded — and the panel says so
  rather than letting somebody believe the observation was kept.
- **THE TOP CANDIDATE IS NOT THE CHOSEN ONE.** A player who scrolls past the leading answer and
  confirms a lower one used to leave a row reading `top = Oxalis dillenii 0.41` beside
  `confirmed = Wood Sorrel`, with nothing saying dillenii had been REJECTED — a row attributing
  a taxon to somebody who explicitly declined it. The whole chosen candidate is written
  alongside, and the leading answer is left exactly as it was.
- **CARD MEMBERSHIP NEVER PROMOTES A CANDIDATE.** `outcomeFor` reads RANK — whether the
  provider's own leading answer is confirmable — never a score and never "is one of these a
  Plantdex card". A 0.09 deck species below a 0.41 non-deck one leaves the outcome `uncertain`.
  Reversing that would let the collection overrule the identifier.
- **`npm run verify` CANNOT TYPE-CHECK THE EDGE FUNCTIONS, AND THAT HID FOURTEEN ERRORS.**
  `supabase/functions/**` is excluded from this project's tsconfig and ESLint because it is
  Deno. `npm run check:edge` runs `deno check` over all four entrypoints; its first run found
  `providers.ts`'s `failure()` helper typing its `kind` as
  `IdentificationResult extends { kind: infer K } ? K : never` — which looks like it selects the
  failure half of the union and does not, because a conditional type distributes over a naked
  TYPE PARAMETER and never over a concrete union alias. It evaluated to `never`, so all
  fourteen call sites were errors, and 1,084 green unit tests could not see one of them. It is
  part of `npm run verify`, between `typecheck` and `test`, so an edge-function change cannot
  pass verification without it. It fetches a Deno toolchain on first run and is cached after.
  Deliberately WITHOUT `--node-modules-dir=auto`, which `deploy-function.yml`'s own copy
  carries: that workflow restores an npm cache without running `npm ci`, so Deno finds no
  `node_modules` to resolve `npm:` specifiers from. `verify` runs `next build` and `vitest`
  and therefore cannot run at all on an uninstalled tree, so the flag would buy nothing there
  and costs a `deno approve-scripts` warning on every run.
- **A supra-specific taxon may qualify for a card and may NEVER become an exact species.**
  `Taraxacum sect. Taraxacum` opens the Dandelion card; it is not rewritten to *T. officinale*,
  and `speciesConfidenceFor` returns `unresolved` above species rank BEFORE it looks at the
  score — a section named at 0.99 still has not said which species. The fix that made this
  real was in `normalizeName`, which used to collapse every `Taraxacum sect. X` onto one key:
  so *sect. Erythrosperma* — deliberately refused — became an `exact` confirmable Dandelion.
  Sections stay distinguishable; `sect. Ruderalia` is carried as a SYNONYM of `sect.
  Taraxacum` (IPNI/POWO 254151-1), not as a second group, and whichever name the provider
  used is what gets stored.
- **An accepted group is RESEARCH, never inference.** `acceptedGroup` members are curated
  explicitly, each with a `note` saying why and a `source`. Nothing derives accepted taxa from
  genus membership — that would quietly turn every card into a genus card and rewrite *Oxalis
  dillenii* as *Oxalis stricta*.
- **`pendingCuration` is a placeholder, there is exactly ONE, and it must stay that way.**
  Goldenrod (`solidago-canadensis`) keeps genus-wide behaviour because *Solidago* is
  taxonomically difficult and the accepted list is a botanical question — inventing it here
  would be inventing botany. **It is TEMPORARY and still open.** Card #03 prints a binomial,
  not `spp.`, so under the curated model it has no business claiming its whole genus; it holds
  that scope only so live coverage does not narrow silently before the research is done.
  Every match through it is tagged `eligibility: 'legacyGenus'` — never `acceptedGroup`, never
  `genusCard` — precisely so the temporary rows are findable later by the reason they were
  written, and the observation itself is never rewritten to *S. canadensis*. Curating it is a
  content change with a zero-row migration: replace the scope with an `acceptedGroup` whose
  members each carry a `note` and a `source`. Do not broaden it, do not narrow it, and do not
  populate that list by reading a flora and guessing. `observed-taxon.test.ts` fails if a
  second `pendingCuration` appears, which is the point: a compatibility state nothing stops
  spreading is just a design.
- **The provider is a SERVER-SIDE choice and neither key may reach the browser.**
  `PLANT_IDENTIFICATION_PROVIDER` selects PlantNet or plant.id behind one normalised shape,
  so swapping is a branch in `identify-plant` plus a normalizer in `_shared` — not a change to
  the matcher, the scan UI or the reducer. Unset means `plantnet`, which reproduces today
  exactly; an UNKNOWN value refuses, because falling back would let a typo look like a working
  deployment answering from a provider nobody chose. The key gate follows the SELECTED
  provider — it read `PLANTNET_API_KEY` unconditionally, which on a plant.id deployment would
  have refused every scan and blamed a provider nobody was using.
- **`isPlant` is `boolean | null`, and only an explicit `false` blocks.** PlantNet does not
  answer that question, so `null` means "not asked" and must never be read as a yes. Parsing
  is fail-closed: a response that does not match the expected shape is a `schema` failure, not
  a partial result. No test spends a provider credit and no captured real response is
  committed.
- **An observation is TWO OR THREE PHOTOGRAPHS OF ONE PLANT, refused in both places.** Both
  providers treat the set as one individual, so a caller sending two different plants gets a
  confident blend. The browser disables its button below two; the endpoint refuses
  independently, because it is reachable without the button. Every image goes through
  `IDENTIFY_PROFILE`, which has no path returning original bytes.
- **The observed-taxon columns are additive and nothing backfills them.** 0006 adds four
  nullable columns to `sightings`; `isSighting` deliberately does NOT require them, because
  every sighting logged by hand from a card page involves no identifier at all. Requiring one
  would make `read()` filter out real history — the guard's own failure arriving from the
  other direction. A sighting with no observed taxon means we never knew one, and inventing
  one retroactively would be fabricating a botanical record.
- **`TAXON_RANKS` and `SPECIES_CONFIDENCES` are ARRAYS with the types derived from them**,
  because the database repeats both as CHECK constraints and a union gives nothing to compare
  a migration against. A constraint NARROWER than the union does not degrade — Postgres
  refuses the insert, so a subsection observation would be rejected outright and the sighting
  lost. `identification-schema.test.ts` holds them equal, and also holds the remote adapter to
  reading AND writing every field: a missing key in the insert object is a valid insert that
  silently stores null.
- **Comparison mode takes TWO switches plus a named account.** A flag alone would mean every
  signed-in player is in an experiment — it doubles the shared API spend and keeps a record of
  somebody's scans for a purpose they had no part in. The alternate provider's answer is
  recorded and DROPPED; if it reached the response, an allow-listed account would silently be
  using a different identifier from everybody else and the comparison would measure the wrong
  thing. The write is detached and caught: telemetry that fails is a missing row, never an
  error somebody standing in front of a plant is shown.
- **`identification_comparisons` has no update policy, and confirmation is a JOIN.**
  `scans.identification_observation_id` carries the id the function minted, and
  `scans.confirmed_herb_id` already holds what the player confirmed — so "did this provider
  agree?" needs no column anybody goes back and edits. Anything that would need one is the
  wrong design here. It is user-scoped, so it is in `USER_TABLES` and in the export:
  telemetry somebody cannot download or delete is not telemetry, it is a record kept about
  them.

## V0.4 commerce

A Stripe Payment Link behind `/shop`. The site stays a static export; there is no commerce
backend and no order state anywhere in this repository.

- **No Stripe key of any kind belongs in this repo**, secret or publishable — a Payment Link
  needs neither, and that is the whole reason it was chosen over a custom integration. No
  Stripe.js either: the buyer types their card on Stripe's origin, and loading a script here
  would change the entire PCI position. `shop.test.ts` fails the build on both.
- **The Payment Link is regex-validated to a Stripe host.** This value is the destination of
  the loudest button on the site, so a mistyped or tampered repo variable must turn the
  button *off* rather than send buyers somewhere else with a card in hand.
- **Price, shipping, delivery times and returns are owner inputs, never defaults.** Both
  `NEXT_PUBLIC_STRIPE_PAYMENT_LINK` and `NEXT_PUBLIC_DECK_PRICE` must be set or `/shop`
  renders an honest "not on sale yet" state. Tests refuse a hard-coded price, an invented
  delivery estimate and any scarcity or stock claim — AGENTS.md prohibits fabricated
  shipping and inventory claims outright, and a launch page is exactly where they appear.
- **`/shop/thanks` prints no order data.** The page is static with no Stripe secret, so
  anything read from `session_id` would be unverified — a confirmation anyone could forge by
  editing a query string. It confirms the event, points at Stripe's receipt as the record,
  and claims no delivery date.
- **A CTA never displaces a safety notice.** Four placements, one per page, each *above* the
  notice. Pushing the caution down to make room is the same regression as downgrading its
  weight. The plant CTA renders only on a discovered card — a locked page's job is the
  discovery loop.
- **Terms of Use and Terms of Sale are separate pages**, because one governs a free website
  and the other governs buying a physical object. `/terms` once claimed "there is no shop, no
  checkout and no payment processing anywhere in the application", which stopped being true
  the moment `/shop` shipped — exactly as the privacy page's "no analytics" sentences did.
  `legal.test.ts` now fails if a `/shop` route exists while `/terms` denies it.

## Boss Form challenges (Dandelion pilot, OFF)

Four question formats (pick the picture, spot the feature, lookalike showdown, quick pick), three
short activities and a ten-question Boss Trial. Dev branch only; nothing deployed, flag off.
Plan and reasoning: `docs/boss-form-revised-questions-and-ux.md`, `docs/boss-form-implementation-plan-v2.md`.

- **Every answer is an integer index, whatever the format.** A picture is an image id, a tapped
  part is a region id (the screen turns a tap into a region; the server never sees coordinates),
  a quick pick is short text. That is why the four formats share one server scorer.
- **Nothing unreviewed is served, and an item missing a photograph or ruling is disabled even in
  preview.** `CHALLENGE_REVIEWS` and `READY_ASSETS` are both empty; the cat's-ear items `require`
  a branched-stem photograph and a reviewer's ruling on the wording. The old note said "branched
  LEAFY flowering stems", and the sources describe leafless stems with small scale-like bracts and
  branching that is usual, not universal. "Hollow" is never a difference.
- **Compare passes at 2 of 3 and has no second chance; Part Spotter and Habitat get one; the
  Trial gets none.** `RETRY_ACTIVITIES` is the one rule, read by the builder, the scorer and the
  screen. A retry is a DIFFERENT question on the same fact, because the feedback has just
  revealed the first answer. Pure guessing passes Compare 50% of the time; the Trial, at under
  0.1%, is the real gate. `challenge-odds.ts` computes this exactly.
- **The draft bank must not ship.** `next.config.ts` defaults `NEXT_PUBLIC_BOSS_FORMS` to `'off'`
  so the bundler drops the dynamic import in `ChallengeGate`; a test searches a built `out/` for
  the draft prompts. Hiding them behind a screen would still publish them in a JS file.
- **`challenge_completions` and `boss_forms` are in the account export and in deletion**, like
  every user-owned table, and `account-security.test.ts` keeps both lists equal.
- **No timers, no randomness, no blur, no check-mark glyph** in the screens (a drawn SVG tick is
  used; the glyph renders as emoji on some phones). One-shot animations are listed in the
  reduced-motion block.
- **The atmosphere is CSS and inline SVG only, nothing in it loops forever, and it is CONTAINED.**
  Pine silhouettes, the existing `pixelForest()` strip, a golden light and five drifting seeds
  live inside `BotanicalStage`, which ends where the content ends. It first shipped as a fixed
  full-screen layer: at `z-0` it painted OVER the footer text, and at `-z-10` the fern strip still
  ran behind the footer links. The strip is now an ordinary block after the content, so it can
  never sit behind the footer or the bottom navigation. Seeds make three slow passes and rest; the
  hub's aura breathes twice. `.boss-scene[data-paused]` freezes every animation while the tab is
  hidden; `data-skip` lands them on their end state.
- **An element revealed by an animation must not also be hidden by an inline style.** The
  evolution's Boss Form carried `style={{ opacity: 0 }}` and relied on `animation-fill-mode: both`
  to show it, so under `prefers-reduced-motion` (animation: none) the Boss Form never appeared and
  the reduced-motion rule also hid the adult: a blank screen. Animation classes carry their own
  starting state through `both`; reduced motion simply removes the animation. Pinned in
  `challenge-screens.test.ts`.
- **The evolution names only what exists, and a PREVIEW can never pass for an earned one.** The Boss
  Form sprite, the plant's name, and the fixed disclaimer. No XP, badge, frame or collectible,
  because the system awards none. The earned evolution is reachable only from the server's answer
  to a Boss Trial submission; the dev-only preview button says "Evolution Preview" and "Nothing was
  earned or recorded", and the hub gives preview no shortcut past the three rounds.
- **A tap is a percentage of the PICTURE.** The tap photograph is sized from the viewport's height as
  well as its width (so it keeps its own aspect ratio instead of being clipped), and `pointInBox`
  measures against the image box with no frame around it, so a region lands in the same place at
  320px and at 430px.
- **The Boss Form's art is already distinct** (a radiating golden mane, three floating seed puffs,
  taller frame, faster and sterner than the adult), so the Garden marks an earned one with a STATIC
  golden plate and a crown, never a loop. New art, if wanted, is proposed in
  `docs/boss-form-art-proposals.md` and waits for approval.

## Guided walkthrough

A spotlight tour of the real app, offered by the last scene of the welcome intro and replayable from
the profile. `src/lib/walkthrough.ts` is the data (seven steps and a closing card); `AppWalkthrough`
is the overlay, mounted once in the shell.

- **It owns no feature and writes no progress.** Each step is a real route plus CSS selectors for
  markup that already exists, and the Garden step uses static sample sprites because a new player's
  garden is empty. Neither file may import a store, reducer or progression module; `walkthrough.test.ts`
  fails if one appears, and fails if a step's route or primary selector stops existing.
- **The only stored fact is that it was finished or skipped**, keyed by account like every other
  first-run flag, and used only so the intro stops OFFERING it. It never starts by itself.
- **The card is pinned to the bottom and the target is scrolled to the top**, so the card cannot
  cover what it describes. The spotlight is one element whose huge box-shadow is the dimming, and it
  stops easing under `prefers-reduced-motion`, as does the scrolling.
- **A step may not wait on a selector.** If none matches, the step is shown with no hole.

## Page themes

Each major page can have its own atmosphere through one fixed gradient layer, `PageAtmosphere`
(`docs/page-themes.md`). Scan, Collection and Garden are applied; the other six palettes are
defined and wait. It is a server-rendered `position: fixed` element, never a `body` background:
iOS Safari ignores `background-attachment: fixed`. It may not animate, blur or use filters, and
its lighting strengths are capped by contrast: the dimmest text token must stay at 4.5:1 over its
brightest point. The bottom nav stays one solid brand plum on every page. Do not recolour
components to match a page.
