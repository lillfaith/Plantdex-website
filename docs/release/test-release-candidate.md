# TEST release candidate (preview/release-candidate)

TEST only. Nothing here is merged to `integration`/production, deployed, migrated or dispatched.

## Branch SHAs (origin, at build time)
| Branch | SHA |
|---|---|
| agent/scan/native-camera-wiring (base) | a34beb96c7ecf2d93b6b117d59280d494a29fb78 |
| coord/launch-b2 (merged, clean, no conflicts) | b42a94b6928864cb8b4cdc5877c8f2a7bdeb6595 |
| ui/start-copy-test | 74a429a2e6b350ebbd5f436e6922b9c55ce67a98 (already an ancestor of the base; nothing to bring in) |
| preview/security (guard comparison) | 30169735be5b1ae58506a3ff83013d06e513c755 |
| integration (guard + export comparison) | 559f84c74637d7398cf59f0da42cb41ef24620a8 |

## jsdom
Already a pinned devDependency (`^31.0.1`, locked 31.0.1, published 2026-11-13) and in `package-lock.json`; it was only missing from the local `node_modules`. `npm ci` installed it. No package.json or lockfile change was needed or made.

## Verify (sequential)
- lint: 0 errors, 1 warning (`scripts/agent-guard.mjs:247 'changedFiles' is defined but never used`)
- typecheck: pass
- check:edge: pass
- test: 182 files; 180 passed, 1 skipped, 1 failed. Tests 2917 passed, 18 skipped, 1 failed (2936). No file failed to load (jsdom present).
- FAIL `src/lib/ownership.test.ts > coverage > names an owner for every source file`: orphan `src/lib/receipt-floor-ambiguity.test.ts` (added by launch-b2). Fix is one line in `agents/ownership.json`: add that exact path to the coordinator rule "LAUNCH TRACK B SHARED CHANGE REQUESTS" (and change "eight" to "nine"). Not applied here: editing the ownership manifest was refused by the permission classifier, so it needs the coordinator/owner.
- build: pass, run separately because `npm run verify` stops at the test failure.
- audit_sprites.py (run after, not in parallel): no failures, stale builds or errors; no working-tree changes.

## Flag-off export check (NEXT_PUBLIC_NATIVE_WRAPPER unset = off)
Compared `out/` against a build of `coord/launch-b2` (the RC without native work), not `integration`, because integration lacks the launch-b changes. After normalising the build id, 41 of 42 JS chunks are byte-identical by content. The one differing chunk changes only `haptic()`: base reads `window.Capacitor`; RC has no Capacitor reference. Chunk renaming then changes the chunk URL in every page's HTML. Pages such as `/`, `/scan`, `/herbdex` are identical once the chunk and build ids are mapped. No "capacitor" string appears anywhere in the RC `out/`. So it is not byte-identical, and the difference is the expected haptics change. The file-by-file listing was 426 raw differences, all from build id and chunk hash renaming.

## agent-guard (`diff --role coordinator`)
- vs origin/preview/security: 4 files outside coordinator ownership: `src/components/scan/CameraCapturePanel.tsx` (scan), `src/lib/haptics.ts` and `haptics.test.ts` (ui), `src/lib/scan-capture-copy.ts` (scan).
- vs origin/integration: 49 files outside coordinator ownership (scan and ui lane files, `src/app/globals.css`, `PlantSprite.tsx`, sprite-visibility, seed-shelf, scans, etc.). This is an integration-of-lanes branch, so this is expected and needs SCRs or owner sign-off at promotion.

## Applied on TEST
Migrations 0016, 0018, 0019 applied. 0017 (daily offers) NOT applied.

## Owner-only remaining
- TestFlight and Mac steps (Xcode, signing, upload); add redirect URL `capacitor://localhost/**` to the TEST Supabase allow-list.
- Run `docs/release/production-security-posture-check.sql` read-only on production.
- Apply 0017 on TEST (and deploy the daily-offers function) after plan approval.
- Enforcement ON (TEST matrix first, then production); no flips made.
- Decisions B2 (receipt minimum confidence), B3 (grandfather cutoff and import policy), B4 (journal points).
- Resolve the ownership.json orphan above, and the lint warning in agent-guard.mjs.
