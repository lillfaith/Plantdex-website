# polish/b (from c22501ec)

1. Returning Home: objective card is compact (card thumb + companion on a smaller island), the XP caption, objective tag, body copy and achievements are
   hidden on short screens (body stays for assistive tech), so the objective and its key sit above the nav at 390x844 and 320x568 for first find, learn,
   ready-to-master and collector states (`restore-final-shots.mjs` now prints ACTION-VISIBLE / ACTION-CLIPPED per state). A learn objective's card art
   is a link, "Open <plant> card". At 200% text the page scrolls (nothing fits a 568px screen at double size).
2. Nav: the Scan key keeps one design; inactive = plum disc, gold ring, muted label; active = same disc with a thicker ring and halo, gold underlined label.
   The bar uses fixed pixel sizes so large text cannot grow the key over content.
3. 200% reflow: nav labels, tabs, toolbar, profile hero (Edit profile now on the eyebrow line, in the flow), habitat rows, leaderboard title and counts,
   seasons, safety link, first-quest chips. See `v11-layout` output.
4. Harness: plant-profile states are framed on the character panel and the script fails on any byte-identical capture.
A) Mystery cards show the companion's solid silhouette again (Collection tiles and Explore tiles); no name, number kept. Expansion drafts stay gated by
   the existing Collections bar, untouched.
C) Journal and sighting history show the plant's sprite at the current growth stage (placeholder when none).
