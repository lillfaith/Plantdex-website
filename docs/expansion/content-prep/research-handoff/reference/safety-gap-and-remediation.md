# Expansion cards (#57-141): why none can ship, and the shortest honest path

Status: read-only audit, 2026-12-07. Sources: `docs/expansion/audit/draft-85-gaps.csv` and `summary.json` (draft branch head 26e9dea), the Safety Correction Handoff, `docs/expansion/pilot/research/`, `docs/release/app-store-readiness.md` section C. The review is not relaxed or bypassed by this document. No code or data was changed.

## Failure categories

| Category | Count (of 85) | Examples | Blocking |
|---|---|---|---|
| Safety/caution wording never reviewed (`safety_caution_review_status` = NEEDS REVIEW; QC NEEDS REVIEW; implementation BLOCKED; handoff: "do not publish without final botanical/safety review") | 85 | all | Yes |
| Caution is a generic placeholder ("Identify positively before use/eating"; handoff says these are editorial, not printed copy) | 25-27 | #59, #64-66 area, see CSV | Yes |
| Species-specific cautions that are precautionary or unsourced (liver/PA, pregnancy, thujone, oxalate, "seeds toxic") | 15 flagged in draft text | #57, #58 (liver), #67 (oxalate), #60 (seeds: NOT FOUND in sources), #61, #69, #70, #75, #77, #81, #87, #102, #105, #107, #125, #135 | Yes |
| Wording that reads as advice ("cook and eat in moderation", "seeds swell; drink plenty of water" sourced only for other species) | 2 confirmed in pilot, rest unchecked | #67, #68 | Yes |
| Look-alike / toxic confusion not stated (e.g. #57 boneset vs white snakeroot) | pilot found 1 of 5; other 80 not researched | #57; #67 hybrids; #60 | Yes |
| Daisy-family allergy line only | 7 | #64, #66, #120, #123, #131, #134, #137 | Yes (needs ruling that this suffices) |
| No citations: 59 references MISSING, 26 NEEDS REVIEW; 78 cards have zero located direct references; 3 research URLs per plant are search links, not sources | 85 | all but 7 | Yes |
| Healing Traits with no icon; compounds not in table (71); usable parts/preparations lacking art | 78 / 71 / 27 | #58, #59 | Not safety; blocks complete card |
| Artwork: 80 have no sprite files, 73 no tall preview, 10 no card base, others are shared placeholders | 80 / 73 / 10 | only #57-61 and #67-71 have approved art batches | Not safety; blocks display |
| Provenance/licence of art and source zips (one zip, #67-71, has no recorded hash; photos for review unlicensed-checked) | 5 cards plus all photo use | #67-71 | Yes for #67-71 until recorded |
| Wiring: cards are hidden outside `CATALOGUE`; database refuses new card ids until the catalogue migration | system-wide | n/a | Yes (engineering, after review) |

## Shortest remediation path

| # | Step | Who | Hours |
|---|---|---|---|
| 1 | Owner decision on the subset policy below | Owner | 0.5 |
| 2 | Pilot research is done for #57, #60, #67, #68, #80 (proposals only). Reviewer rules on each flagged line: keep, reword, or drop; confirm look-alike wording | Botanical/safety reviewer | 6-10 |
| 3 | Agent drafts final card copy and `SITE_CAUTIONS`/look-alike entries per ruling, with citations a human has opened (not search URLs) | Agent | 3-4 |
| 4 | Reviewer sign-off recorded per card in a review file (card, reviewer, date, wording hash) | Reviewer | 1 |
| 5 | Importer refuses to promote a card without its sign-off record; test pins it | Agent | 3 |
| 6 | Record the missing zip hash for #67-71; confirm art licence/provenance | Owner | 1 |
| 7 | Catalogue migration, promotion of signed-off cards only, full verify, owner deploy approval | Agent then Owner | 4 plus approval |
| 8 | Repeat 2-5 for remaining cards in batches of 5 (about 6-10 reviewer hours each batch; about 17 batches) | Reviewer, Agent | 100-170 |

Pilot subset reaching a shippable state: roughly 20-30 hours, of which 8-12 are the reviewer's. The full 85 is a separate, much larger reviewer commitment.

## Recommended subset policy (OWNER DECISION, not made here)

Ship only cards that individually pass recorded review. Start with pilot cards #57-61 and #67-71 (art batches exist). Any card whose caution is still a placeholder, or whose look-alike risk is unresearched, stays held. No batch is released as a group. Native app submission should not wait on the rest: the app can launch with the existing 45 plus 9 cards. App-store readiness section C item 1 stays open until at least a signed-off subset exists.
