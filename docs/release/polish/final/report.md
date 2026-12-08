# Polish final: report (code commit `b635b7b6`, branch polish/final = polish/a + polish/b)

TEST only. No migration, deploy or production touch. Lane A and lane B merged with no conflicts; no qa-* page is tracked.

| Issue | Root cause | Fix |
|---|---|---|
| Blank Next on the celebration | globals' `.ff-btn--primary:hover` is a `background:` SHORTHAND: after a tap (phones keep :hover) it reset the gradient to none, leaving dark text on a dark dialog | every state of a gradient key re-states the image (`restore-lane2.css`) |
| "Collection 0 of 45" after a find | QA harness mounted the celebration with no committed discovery; the real path reads committed state | harness seeds the commit; `celebration-data-source.test.tsx` drives the real provider + celebration |
| XP bar empty after a payout | a find landing on a level floor is 0% of the new level; fill started 350 ms late | 3% floor after any payout (celebration and returning Home); fill starts at 60 ms |
| Celebration at 200% | header and keys took most of a 568px screen | keys and header size to the viewport; stage scrolls |
| Scan busy | repeated helper text, equal-weight alternatives | camera tile first, one outlined library key, helper text screen-reader-only, Continue dominates review, Retry is the primary recovery key |
| Learning unclear | small growth, no route to mastery | large Before / Now islands, "Find it again to master it" |
| Mastery ended in the Garden | one fixed action | final-form card with next adventure from committed progress (find next plant, or habitats) |
| Garden selection | action did not follow stage | learn / find again / explore, with identity and stage |
| "Check before you log" | new | companion silhouette on an eligible, undiscovered, confirmable match only; reveals and awards nothing |
| Draft verify failures | scan-feedback tests pinned the quiet Retry | updated to the primary key |

Verification: one clean `npm run verify` (3166 tests) then `audit_sprites.py` (exit 0); camera-recovery and auth-return pass; v11-layout has no failures on real routes (the three FAILs are the temporary /qa-celebration harness route, which paints its dialog from y=0, identical on restore/final). A SIMULATED recording of the journey is `journey-SIMULATED.webm`.
