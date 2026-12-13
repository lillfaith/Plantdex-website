# Master prompt, reconciled with later decisions (private TEST)

Branch `coord/quest-entry-test`. Decisions made after the prompt was written win where they differ.

## Standing decisions applied
- Nav is Home · Collection · Scan · World · Explore. World opens Garden and keeps Garden · Seed Shelf · Habitats. Explore keeps Habitats (opens World), Research, Learn.
- Field Quests (`/quests`, preview-gated): explicit **Start Georgia Habitat Trail**, one shared **Choose a state** picker (Field Quests, World → Habitats, Profile), the illustrated map with idle details and scenery plants, quest-origin Scan with **Back to the trail**.
- The four-stage first-find celebration and the final reward layout are unchanged.
- One trail gate: `NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW=on`. While You Were Away stays labelled fixture data; only the five allowlisted pilot rules are active.
- XP, quest eligibility, prior-find credit and reward rules are untouched (no edits to the reducer, progression, mastery, research, deck or matcher).

## Checklist (I = implemented, P = already present, B = blocked)
| Item | State | Notes |
|---|---|---|
| Home: shortened header, collapsed While You Were Away, one featured action, `Master {plant}`, Field Research off Home | P | Built earlier on this branch; geometry checked at 390×844 and enlarged text |
| While You Were Away pilot, fixture-labelled, unreviewed rules inactive | P | Live mode renders nothing |
| While You Were Away on live weather / field-stage data | B | No live weather or field-stage source exists yet |
| Profile: identity and rank focus (gold rank pill + level) | I | `ProfileHero` |
| Profile: stats grouped under "Your field record", settings separated | I | `ProfileView` |
| Profile: shared **Choose a state** picker; legacy region-only selection asks the player to choose | I | Nothing converted or overwritten; trail progress untouched |
| Scan: three-step indicator (Take a photo → Identifying → Review match) driven by the real stage; indeterminate while identifying | I | `ScanSteps`; still motion under reduced motion |
| Scan: permission, retry, cancel, uncertainty states; camera-verified collection; library identify-only | P | Unchanged |
| Collection: card-first grid, ownership and learning status on each tile | P | Found/Learned/Mastered filters and per-tile stage |
| Plant detail: card art prominent, status chip, field-note sources in Sources, safety wording | P | |
| Plant detail: trail link in the Progress tab (was above the discover panel) | I | `ProfileTabs` |
| Seed Shelf: illustrated shelf, concise empty state | P | |
| Seed packet confirmation links to **View Seed Shelf** only when a packet was saved | I | Label changed; outcome is separate from a collectible unlock |
| Garden seedling in the reward stage only when awarded | P | `inGarden && companion === 'sprite'` |
| After a find, show only what changed (XP, level, trail line, research) | P | Each line is conditional; repeats say nothing |
| Quest = field goal; mastery = revisit a plant (`Master {plant}`); Journal = observations; Field Research under Explore → Research | P | |
| Field Quests page, explicit start, state picker, map animation, scenery, Scan return | P | Built earlier |
| Georgia trail out of preview | not done | Per instruction, the same preview gate stays |
| Physical-iPhone walkthrough, full regression, debugging pass | B (by plan) | After this handoff |
| Native iOS build (IPA) | B here | Needs a Mac with Xcode; a ready web bundle and exact steps are in the handoff |
