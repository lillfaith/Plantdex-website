# Security milestone: owner decisions and ordered TEST/production verification plan

Status 2026-12-06. Proposal only. No TEST or production operation has been run. Production is untouched.

## A. Decisions needed (safe default first; nothing changes silently)

| # | Decision | Recommended default | Trade-off |
|---|---|---|---|
| D1 | Receipt confidence and ambiguity | A receipt is issued only for the provider's LEADING candidate, only for an eligible match basis (exact, synonym, acceptedGroup, curatedEquivalent, genusCard), and only if that candidate clears a PROVIDER-SPECIFIC noise floor AND is not within an ambiguity margin of a different card's candidate. Otherwise: no receipt; the UI asks for a clearer or second angle. The floor is a spam filter, not proof: nothing here establishes botanical certainty, and the copy never says "verified". Floors are calibrated per provider from fixtures (blank/grey, wrong-species, lookalike pairs), not guessed; PlantNet and plant.id scores are not comparable. | Some genuine finds need a retake. Today ANY eligible candidate at any score (even 1%) earns a receipt (`receiptItemsFor`; `claim_discovery` ignores confidence). Changes the card-awarding path (coordinator) and needs one paid live proof (blank image). |
| D2 | Signed-out collecting | NO for V1 (already coded). Signed-out can browse, scan and identify; collecting needs an account. | Any signed-out unlock is a client claim; a server cannot authorise it. The secure alternative is Supabase anonymous sign-in (a real `auth.uid`, so receipts, RLS and caps work), later upgraded to a full account. That needs anonymous auth enabled, per-IP/device abuse limits, and a link-identity flow; it is post-V1 work. |
| D3 | Journal points | Keep Journal free of XP (it already pays none). Board points for a journal entry already require a legitimately HELD server discovery plus a photo or a 24+ character note, first entry per species, 4 species/UTC day. Recommended: count only entries with an app-processed photo for Board points; show text-only entries as personal progress with no competitive credit. | Backend (SQL function) change, needs your approval. With camera-only enforcement the card behind an entry is camera-earned, so the residual exposure is the self-declared note, worth at most 15 points per species. |
| D4 | Grandfathering | Grandfather every server `discoveries` row existing at the enforcement cutoff (server clock, set when enabling; never future). No revocation, no rescoring (your standing rule). Record the count at cutoff. Local-only (signed-out) records are NOT grandfathered and stay on the device. Fabricated entries cannot be told apart from real ones without a trust signal; do not try. | If you later want the Board to ignore uncorroborated pre-cutoff rows (no matching scan/sighting), that is a separate leaderboard change with its own approval. |
| D5 | Field Research reset boundary | Server UTC day for V1 (implemented in `coord/daily-offers`), with copy that states it ("refreshes 00:00 UTC; 7 pm in New York"). Do not pretend it is local midnight. | A player-local boundary needs a stored per-account IANA timezone (set once, changeable at most monthly, validated), and the board day computed from the server clock plus that zone. Friendlier, more code, more abuse surface. Recommend after V1. |
| D6 | Capture-session cap (Safari strands sessions) | Server change: when the account is at the cap, `open_capture_session` evicts the OLDEST UNUSED session instead of refusing (no receipt or replay weakening; used sessions are never reopened). Design note in `docs/release/safari-session-resilience.md` (branch `agent/scan/session-resilience`). | Migration. Without it, rapid reloads can lock collecting for up to ten minutes. Client-side mitigations are already in the branch. |

## B. Ordered verification plan (each step names its approval)

Read-only steps need no mutation but still need your go-ahead where they touch a live project.

| # | Step | Where | Mutation? | Needs your approval |
|---|---|---|---|---|
| 1 | Local gates: full `npm run verify` on the final combined commit, `check:edge`, local Postgres tests for 0017 | local | no | no |
| 2 | TEST preflight (read-only): `docs/release/v1-test-preflight.sql` reports 0013 (`has_0013`), 0009, 0014, 0016 pieces and `enforcing` | TEST SQL editor or the read-only checkpoint workflow | no | yes (to run on TEST) |
| 3 | Production posture (read-only): `docs/release/production-security-posture-check.sql` (0016 presence, enforcement flag, triggers, policies, claim-function grants, aggregate counts only; prints no player data or secret) | production SQL editor, run by you or authorised dispatch | no | **yes, explicitly** |
| 4 | Read-only config checks: `check-function-secrets.yml` (names/yes-no only), `check-collection-entitlements.yml`, `function-identity.yml`; confirm deployed scan limits vs repo (an older note recorded deployed 30/5 vs repo 10/5) and the shared provider backstop | TEST (then production when authorised) | no | yes |
| 5 | Apply `0017_daily_research_offers.sql` to TEST via `run-migration.yml`, then re-run the preflight/verify | TEST | **yes** | **yes** |
| 6 | Deploy `herbdex-action` and `delete-account` to TEST via `deploy-function.yml` (exact functions per `edge-shared` drift check) | TEST | **yes** | **yes** |
| 7 | Enforcement-ON window per `docs/release/v1-enforcement-on-test-plan.md`: record initial state, ON with a server cutoff, run `npm run verify:supabase` with `E2E_ENFORCEMENT=on`, always-OFF step, read back `enforcing=false`; at most 2 provider calls | TEST | **yes (temporary)** | **yes** |
| 8 | Disposable accounts cleaned through `delete-account`; residue counts zero | TEST | cleanup only | with step 7 |
| 9 | iPhone rehearsal on the updated TEST-only ZIP | your phone | no | you |
| 10 | Production rollout (migrations, functions, flags, enforcement) | production | yes | **separate approval per step** |

Initial/final state to record for step 7: `discovery_enforcement.enforce` (expected false before and after), `discoveries` and `discovery_grandfathered` counts before/after, `research_daily_offers` existence, deployed function versions.

## C. Rollback
- Enforcement: `select public.set_discovery_enforcement(false, null, 'x');` (revokes nothing).
- 0016: `docs/discoveries/sql/0016_rollback.sql` (drops triggers/functions; tables and rows stay).
- 0017: drop the trigger and two functions; the offers table and completion rows stay; redeploy the previous `herbdex-action` (old clients keep working; daily payouts simply stop until redeployed).
- Client: redeploy the previous static build.

## D. Legacy data
Existing `discoveries`, `research_completions`, sightings and scans are never rewritten. Legacy completed dailies stay; no offers are backfilled. Local-only progress is not imported (`leftOnDevice` counts are shown).
