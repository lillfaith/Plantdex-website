# Receipt confidence floor (B2): owner-reviewable decision

Status: IMPLEMENTED ON BRANCH `coord/launch-b`, NOT applied anywhere remote, NOT deployed.

## The defect
`issue_capture_receipts` (0016) ignored the provider's score and `receiptItemsFor` filtered only on match basis, so any eligible candidate, even at about 1%, earned a receipt and `claim_discovery` unlocked the card.

## The fix (minimal)
One constant: `RECEIPT_MIN_SCORE = 0.15` (`src/lib/observation-capture-receipt.ts`), mirrored by `capture_config().receipt_min_score` in migration `0018_receipt_confidence_floor.sql` (a test holds them equal).
- Edge (`identify-plant/capture.ts` via synced `receiptItemsFor`): a candidate below the floor, or with a missing or non-finite score, gets no receipt (fail closed).
- Database (0018): `issue_capture_receipts` re-checks the floor (the edge function is not the boundary); `capture_receipts.score` stores the score; `claim_discovery` refuses a NEW claim on a receipt with a low or null score (`receipt_ineligible`). A receipt already claimed is never revoked.
- Client (`scan-receipt.ts`): `decideConfirm` / `shouldClaim` skip the claim below the floor and show a retake line. Presentation only.
- Tests: local PG (`scripts/test_migration_0018.sh`, 8 checks, applied twice), unit tests for floor/mirror/edge parity.

## Why 0.15
From `v1-receipt-eligibility-policy-proposal.md`: observed junk scores 0.001; lowest observed legitimate PlantNet score 0.196 (yarrow); 0.15 sits between and is not the 0.35 "moderate" band, which would deny real finds. A floor stops noise, not misidentification.

## Owner decisions still open
1. Floor value (0.15 provisional). Raising to 0.20 still admits the lowest observed legit score by only 0.004; field data should set it.
2. Leading-candidate-only (D1 in `security-decisions-and-test-plan.md`). NOT implemented: it would deny a player choosing the 2nd listed candidate. The floor applies to every candidate, listed or top.
3. Ambiguity margin (two different cards close together) and a stricter plant.id floor: not implemented.
4. Receipts issued before 0018 have no score and become unclaimable (they expire in 30 days; TEST only).
5. Apply 0018 to TEST and deploy `identify-plant`: needs approval (not done).
