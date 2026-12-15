# Reference images for the regional plant guide

One pair of real photographs per plant — a **whole-plant** (or habitat) picture and a **close-up** of a recognisable leaf, flower or fruit — shown in World → Garden ("Look for These in
[State]"), World → Habitats ("Noteworthy Plants in [State]") and on the plant's own page (with credits).

## Where things live

| What | Where |
|---|---|
| Manifest, keyed by canonical species id | `src/data/reference-images.json` (written only by `scripts/reference_images.py`) |
| Files, served by the static build from PlantDex's own hosting | `public/reference/regional/<species-id>/whole_plant.webp` and `detail.webp` |
| Readers | `src/lib/reference-images.ts` (manifest), `src/lib/regional-photos.ts` (what an entry shows) |
| The card preview | `herb.thumb`, a **separate asset**; never part of this library |
| Player scan photographs | their own store; never read or written here |

Each manifest image has: `role` (`whole_plant` | `detail`), `path`, `alt`, `width`, `height`, `bytes`, `source` (provider, observation URL, photo id, original URL), `photographer`, `license` + `licenseCode` +
`licenseUrl`, `attribution`, `changesNote`, `verification` (iNaturalist quality grade, taxon id, agreements) and `retrieved`.

The same species uses the same files everywhere: the Garden guide, the Habitats tile badge and the plant page all read the one entry.

## The flag

`NEXT_PUBLIC_REGIONAL_PHOTOS=on` shows the library. It is **on in the TEST build** and **unset in the store build** (`release/flags.production.env`) until the owner approves the photographs. With it off the guide
shows the plant picture from the card's own artwork instead, and nothing else changes.

## Where a photograph may come from

Only **iNaturalist research-grade** observations (the community agreed on the species), where the **photo's own licence** is **CC0** or **CC BY** (never NC, and never the observation's licence standing in for the
photo's). Nothing is generated, drawn or borrowed from another species, and mock-up images never enter the library. The ingest re-checks all of this from the observation itself before it writes a file.

## Add or replace a pair for the next expansion plant

The sandbox cannot reach iNaturalist, so both steps run in GitHub Actions (`.github/workflows/reference-images.yml`). A **request file** is the trigger.

1. **Find candidates.** Edit `reference-requests/candidates.txt` — one `species-id=Scientific name` per line (the id is the card's id in `src/data/herbs-expansion.json`) — and push the branch
   `coord/regional-collection`. The run pushes a contact sheet and provenance JSON per species to the branch `reference-candidates` (`candidates/<id>/sheet.jpg`, `candidates.json`). It selects nothing.
2. **Choose.** Open the sheet. Pick **two different photographs**: a `whole_plant` (the plant as it grows, or its habitat; landscape-leaning crops best) and a `detail` (a leaf, flower or fruit that identifies it). Prefer
   two different observations. Note each one's `observation_id` and `photo_id` from `candidates.json`, and write alt text that describes what the picture shows.
3. **Ingest.** Write `reference-requests/picks.json` and push:

   ```json
   { "species-id": { "scientificName": "Genus species", "commonName": "Common name",
       "whole_plant": { "observationId": 1, "photoId": 2, "alt": "What the whole-plant photo shows." },
       "detail":      { "observationId": 3, "photoId": 4, "alt": "What the close-up shows." } } }
   ```

   The run re-verifies each pick, writes mobile WebP derivatives (whole plant ≤ 800 px wide, close-up ≤ 480 px, quality 78, metadata removed) and merges the manifest, then pushes the branch `reference-images-ingest`.
4. **Bring it in.** `git fetch origin reference-images-ingest && git checkout FETCH_HEAD -- public/reference/regional src/data/reference-images.json`, run `npm run verify`, and commit. To **replace** a pair, ingest
   the same species id again (each role is replaced; the other is kept).

`src/lib/reference-images.test.ts` checks every entry: licence, provenance, distinct photographs, file present and under 150 KB, dimensions equal to the manifest, and no stray files in the library.

## How the guide uses them

* The metadata for all three suggestions is read together (`guidePhotosForAll`), then the space is reserved from the image dimensions so nothing moves when a file arrives. The first entry loads at once; the rest are lazy.
* If one photograph is missing or fails to load, the other **fills the row**; if neither loads, the card-art picture takes its place. The Garden prefers plants **that have images** for its slots; a plant without
  images is still listed in the state's Habitats collection.
* The plant page prints each photograph's photographer, licence, a link to the original observation and the attribution line (`RegionalReferenceCredits`).
