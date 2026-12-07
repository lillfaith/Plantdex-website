# PlantDex reference board

Design research only. No app code changed. Dec 2026. Branch `design/reference-board`.

Rule for everything below: families are studied for transferable *principles in words*. Nothing here copies another property's interface, art, names or layouts, and no direction may imitate one.

## 1. The owner's own references

**Honest note on inputs.** `inspo_for_claude_1.svg` (4.5 MB) rendered with headless Chrome at 3090x844 is the same seven 390x844 mobile artboards as the "current app" export, but in an edited, layered Illustrator-style state (95 embedded rasters; the 21 hidden layers are shadow/mask plates, fully transparent when flattened). It contains no third-party inspiration images. So the owner's references are: (a) that edited board, (b) the 23-page `PlantDex_Design_Review.pdf` (read in full), (c) `plantdex-all-7-artboards_1.svg` (current app). Findings below come from those three.

### What the references do well

| Reference | What works | Why (composition / type / colour / scale / art / feeling) |
|---|---|---|
| **Dusk meadow welcome** (PDF p1, p10: "the best atmosphere in the recording") | Little faces on a dark horizon, gold border, pixel grass strip | The only moment the app is a *place*: art spans edge to edge, dark ground makes the sprites glow, one promise on screen. Emotional appeal: "evening walk". |
| **Garden redesign** (PDF p7: "strongest redesign") | One shared faceted violet field, big outlined sprites on soft shadows, name ribbons, halo on the mastered plant | Characters are the content and are 2-3x larger than the old roster; one continuous ground instead of per-plant boxes; a halo marks status without a badge. |
| **Scan page identity** (p3) | Candy-pink ground, Scout mascot, four framed illustrated steps, pill labels | The page owns a colour and a character; steps are pictures, not paragraphs. Weakness the owner names: camera sits *below* tutorial, XP and optional photos. |
| **Naturalist card** (p4) | Sprout corners, pink level badge, diamond end on the XP bar, tonal stat tiles with pixel icons | A collectible identity object, not a stats table. Owner: "make it the player's identity card"; too much above Collection hides the cards. |
| **Original card as prize** (p6) | Dimensional numbered card, lilac field, quiet shadow, large portrait | Scale and isolation: the card is the focal point and has air. |
| **Seasons** (p15) | Plum + yellow night palette "looks excellent" | Strong two-colour contrast; but lacks shared type/tab geometry with lavender screens. |
| **Collections shelf** (p5) | Fan of purple cards, colour-coded covers (gold / mint / pink-violet) | Cover-as-object grouping; colour *per theme*. |
| **Proposed reward sequence** (p17-18) | Silhouette catches a glint, flips to the real card, its sprite pops into a tiny garden patch (~1.2 s) | One continuous object transformation, not four popups. This is the emotional core to design around. |

### What the references reveal is still wrong (owner's "recoloured website" feeling)
- Every screen is a lavender column of rounded panels with a header, a sticky "FIELD RESEARCH / DONE" bar and a seven-tab bar. Only Garden, Scan and the welcome break out.
- Nested rounded cards (panel in panel in panel: Home's regional quests, Scan's XP panel, save notice).
- Gradient pill buttons, pastel glow rims, many small badges (#03, +1, Lv., diamond, trophy), small caption text under every picture.
- Art is *placed on* the UI instead of being the UI: sprites sit in a strip inside a card; the logo is the only big artwork on Home.

## 2. Public reference families: transferable principles

Sources were descriptive only; several searches returned thin or opinion material and are flagged.

1. **Handheld creature-dex UIs.** Principles: one entry = one large portrait, one number, a few fixed fields in the same place every time; "owned" vs "seen" shown by silhouette vs full colour; the list is a scrolling roster beside a big preview; chunky chrome and a tiny palette keep everything legible at low resolution. Sources: Bitdecay devlog [UI Design at Lower Resolutions](https://bitdecaygames.itch.io/odd-verdure-jam/devlog/486423/ui-design-at-lower-resolutions); Medium critique [Redesigning Cassette Beasts' UI](https://medium.com/@davy_delbeke/redesigning-cassette-beasts-ui-a1c49452ea59) (warns inconsistent menus read cheap); [Game UI Database](https://natalieagus.github.io/50033/resources/uidb) for browsing genre patterns. Evidence quality: low-medium.
2. **Collectible card game card/menu design.** Principles: the card is a fixed-ratio object with a consistent frame, art window, number and rarity treatment; collection screens show *the binder* (grid of cards, gaps visible) before stats; reveal is a ritual (pack, flip, rarity cue). Drawn from general knowledge of the genre; no single citation, treat as designer judgement.
3. **Cozy pixel games.** Principles: show only necessary information, repeat colours and button styles, warm wood/cream/hand-painted materials, UI that belongs to the world (diegetic where it can). Sources: [Designing for Coziness](https://medium.com/kitfox-games/designing-for-coziness-d33d2519a59e); [the art of designing intuitive user interfaces in cozy games](https://sdlccorp.com/post/the-art-of-designing-intuitive-user-interfaces-in-cozy-games/); [Diegetic interfaces](https://www.wayline.io/blog/diegetic-interfaces-game-design) (diegetic UI limits space; hybrid works, as in Firewatch); [Cozy farming UI kit description](https://gamedev.net/forums/topic/720088-cozy-farming-ui-kit-2d-ui-asset-pack-with-interactive-demo) (shared palette, wooden frames, cream panels).
4. **Vintage botanical plates.** Principles: one specimen, centred or gently diagonal, on a bare ground; life-size or near-life-size; whole plant plus separate detail drawings of key parts; small caption block with name and number; hand colouring over linework. Sources: [Botanical Illustration: Redouté, Ehret, Merian and Curtis](https://madegooddesigns.com/botanical-illustration/); [Les Roses, NYPL Digital Collections](https://digitalcollections.nypl.org/collections/les-roses); [Redouté, Swaen](https://www.swaen.com/Pierre-Joseph-Redoute.php); [Botanical illustration, Wikipedia](https://en.wikipedia.com/wiki/Botanical_artist). Besler-specific layout was not found by search; claims limited to what sources state.
5. **Japanese stationery/packaging.** Principles: *ma* / *yohaku*, negative space as an active element (lids left largely unprinted); wide letter-spacing; a small number of named colours with cultural weight (indigo, vermilion, matcha, sumi, warm neutrals); the paper ground is itself part of the design; one small stamp-like mark as accent. Sources: [Ritsumei, Japanese design chapter 5](https://www.ritsumei.ac.jp/~haimes/japanesedesign/pdfs/ch5_compressed.pdf); [Creative Bloq on Japanese minimalism](https://www.creativebloq.com/design/why-japanese-minimalism-is-taking-over-western-design); [amix packaging case study](https://amix-design.com/asoboad/en-package-11-112414.html). Caveat from sources: no single "Japanese palette"; use as attitude, not a template.
6. **Illustrated field journals.** Principles: paper ground, loose ink notes beside a specimen, pressed/taped/stamped objects, handwritten-feeling labels with date and place, uneven rhythm of entries (some large plates, some marginalia). No single citation beyond the botanical sources above; designer judgement.
7. **Art-directed mobile games.** Principles: each screen has one hero image and one primary verb; chrome is minimal and tied to the world; rewards are staged (anticipation, hit, settle) and skippable; scale contrast (huge hero, small supporting UI). Source: the owner's own PDF reward sequence (pp. 17-18) plus [Toptal on game UI](https://www.toptal.com/designers/ui/game-ui).

## 3. Cross-cutting lessons
- Scale contrast beats decoration: one thing at 60-80% of the viewport, everything else small and quiet.
- The screen should be a *place or object*, not a container of panels.
- Colour belongs to a role (ground, ink, reward, state), not to each widget.
- Rarity/status through silhouette, halo and ground, not badges.
