# Receipt confidence floor (B2): owner-reviewable decision

Status: floor PROVISIONAL (0.15). 0018 applied to TEST 2026-12-07 (run 47751879217) and `identify-plant` deployed to TEST (run 47752092478). Production untouched. Enforcement untouched (neither migration references it).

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

## Floor validation table (2026-12-07)
Local PG = `supabase/tests/0018_receipt_confidence_floor.test.sql` + `0018_receipt_floor_ambiguous.test.sql` (`scripts/test_migration_0018.sh`, each migration applied twice). Unit = `src/lib/receipt-floor-ambiguity.test.ts` + `observation-capture-receipt.test.ts`. All pass.

| Case | Result |
|---|---|
| Three close candidates 0.31 / 0.29 / 0.27 | all earn a receipt (top and listed) |
| Low-score leader 0.12 + runner-up 0.11 | no receipt at all |
| Non-leading candidate 0.16 / 0.14 under a 0.6 leader | 0.16 earns, 0.14 does not |
| Selecting a listed candidate above the floor | claim succeeds (DB), client allows |
| Selecting a candidate below the floor | no receipt exists; claim refused; client skips the claim with the retake line |
| Exactly 0.15 | issued and claimable |
| 0.1499 / 0.14 / 0.01 | not issued |
| String score, missing score, score > 1, NaN | not issued (fail closed) |
| `genusCard` at 0.15 / 0.1499 | issued / not issued; `legacyGenus` never, at any score |
| Pre-0018 or null-score receipt | claim refused (`receipt_ineligible`); an already-claimed receipt stays `already_claimed` |

## TEST live check: NOT RUN (stopped, by instruction)
Zero provider calls were spent. A synthetic-receipt check through the RPC needs a way to run ad hoc SQL or sign in as a throwaway account on TEST. The only existing mechanisms are: `run-migration` (files under `supabase/migrations/` only), `release-checkpoint` (fixed SELECTs, does not read these objects), and `live-capture-run` (disabled; it also switches enforcement ON and spends provider credits). None can do it without new code or a toggle, so nothing was improvised. Remote confirmation done: the workflow's own confirm step shows `capture_receipts.score numeric` after 0018. NOT confirmed remotely: `discovery_rules().enforcing` (expected `false`; neither migration touches `discovery_enforcement`). Owner: paste `docs/release/sql/0018_0019_verify.sql` into the TEST SQL editor. No residue was created.

## Open questions
1. Per-candidate floor lets a 0.15 listed candidate unlock a card while a leader sits at 0.16 (close call is not penalised); is an ambiguity margin wanted?
2. Receipts issued before 0018 have no score and cannot be claimed (30-day expiry).
3. The plant.id provider scale may differ from PlantNet's; the 0.15 floor was derived from PlantNet only.
4. Need field data (real candidates) before the floor is anything but provisional.
