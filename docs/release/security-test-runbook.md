# Security test runbook (TEST project only)

Owner-approved window only. Nothing here is for production, and no step is run by an agent. The suite
`e2e/security-matrix.e2e.test.ts` uses the anonymous key and disposable accounts; it holds no privileged key.
Privileged steps below are done by the documented workflow or the owner in the TEST dashboard.

## Ordered steps

1. **Read-only preflight.** Confirm `NEXT_PUBLIC_SUPABASE_URL` is the TEST ref in `.env.local`. In the SQL editor:
   `select enforce from discovery_enforcement;`, `select to_regclass('public.research_daily_offers');`, function list
   for `claim_discovery`, `discovery_rules`. Record the results in the table below (initial column).
2. **Apply 0017** (additive; `supabase/migrations/0017_daily_research_offers.sql`) via the migration workflow.
3. **Deploy `herbdex-action`** from this checkout (`npm run sync:edge-shared` first, `npm run check:edge` clean),
   and confirm `delete-account` is deployed (the suite uses it for cleanup).
4. **OFF run** (current state): `npm run verify:supabase -- e2e/security-matrix.e2e.test.ts`. Expect M2/M3 to
   document the pre-enforcement acceptance; M5 and M9-on-ON skip with their reasons.
5. **ON window**: owner/workflow runs `set_discovery_enforcement` on TEST. Optional fixtures: a pre-seeded account
   created in step 4 or earlier (`E2E_PRE_SEEDED_USER`, `E2E_PRE_SEEDED_PASSWORD`, `E2E_PRE_SEEDED_HERB`), a foreign
   receipt (`E2E_FOREIGN_RECEIPT_ID`) and an expired one (`E2E_EXPIRED_*`) from the capture-flow suite.
   Then: `E2E_ENFORCEMENT=on npm run verify:supabase -- e2e/security-matrix.e2e.test.ts`.
6. **OFF + read-back**: owner/workflow switches enforcement back to the initial state; read
   `select enforce from discovery_enforcement;` and `discovery_rules()` and fill the final column.
7. **Cleanup**: accounts are removed by `delete-account` in `afterAll`. List leftovers with
   `select email from auth.users where email like 'plantdex-e2e-sec-%';` and remove them with the cleanup SQL in
   `docs/release/v1-test-deployment.md`.

## State table (fill in)

| Item | Initial | After OFF run | During ON | Final |
| --- | --- | --- | --- | --- |
| `discovery_enforcement.enforce` | | | | |
| `research_daily_offers` exists | | | | |
| `herbdex-action` version deployed | | | | |
| Leftover `plantdex-e2e-sec-%` users | | | | |

## What each row proves

| Row | Proves | Needs |
| --- | --- | --- |
| M0 | Live switch equals the declared run state (refuses a mislabelled run) | 0016 |
| M2/M3 | ON: direct insert refused, code 42501. OFF: accepted (known pre-enforcement state, asserted not hidden) | 0016 |
| M5 | Pre-enforcement rows stay readable and re-insertable without a receipt | ON, pre-seeded user |
| M6a | A forged receipt id is `receipt_unknown`, nothing written | 0016 |
| M6b | B claiming a foreign id is `receipt_unknown` (forged-id only without `E2E_FOREIGN_RECEIPT_ID`) | 0016 |
| M6c | An expired unclaimed receipt is `receipt_expired` | expired fixture |
| M7 | A refused write leaves no row and the account stays valid | 0016 |
| M8a | One invoke returns at most 3 offers plus `boardDay`; rows are RLS-private | 0017 + function |
| M8b | 180 fabricated `dailyTaskIds` pay nothing, XP unchanged | 0017 + function |
| M8c | Direct writes to completions and offers, and the definer RPCs, are refused | 0017 |
| M8d | 10 parallel invokes: at most 3 offers, no duplicates, cap holds | 0017 + function |
| M8e | A replay pays nothing twice | 0017 + function |
| M8f | B never sees or alters A's board and pays nothing | 0017 + function |
| M8g | Fabricated ids cannot approach the first Field Card threshold | 0017 + function |
| M9 | A legitimately offered, satisfied daily pays 25 XP exactly once | OFF only |
| LB | Board points equal the account's own server rows; no client path raises them | 0011 |

## Limits

Cannot be expressed with anonymous clients: minting a receipt (needs the identifier and a photograph, see
`e2e/capture-flow.e2e.test.ts`), flipping enforcement, seeding a pre-enforcement row, the next-UTC-day board,
service-role trigger checks, old-bundle compatibility. Those stay with the workflow and the deployment plan.
