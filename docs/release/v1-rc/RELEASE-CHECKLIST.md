# PlantDex V1 release checklist (ordered, concise)

Nothing in this list has been done unless it says so. Owner steps are marked **O**. Detail lives in `PRODUCTION-DEPLOYMENT-PLAN.md`; reasons in `BLOCKERS.md`.

## A. Decide (O)
- [ ] D1 expansion: public activation + art/licence for the 62 unrecorded cards (or drop those ids)
- [ ] D2 Field Board in V1 (name filter / report path, or leave unlisted)
- [ ] D3 enforcement ON at launch or after TestFlight
- [ ] D4 replace the "no virtual currency" agreement clause, bump `AGREEMENT_VERSION`; legal review of agreement and privacy copy
- [ ] D5 remove `@capacitor/push-notifications` before the first archive
- [ ] D6 provider plan for the 450/day global cap
- [ ] D7 backup posture (PITR or a manual dump)

## B. Accounts and store records (O)
- [ ] Apple Developer Program account; bundle id `online.plantdex.app` registered (cannot change after first submission)
- [ ] App Store Connect record: name, subtitle, description, keywords, category, support URL and email, screenshots, privacy answers from `APP-STORE-PRIVACY.md`, age rating from `REVIEWER-NOTES.md`
- [ ] Confirm the app icon and launch screen are final

## C. Read-only production pre-flight (O) - plan step 1
- [ ] Release checkpoint, auth config, function secrets, function identity, token, live-site checks
- [ ] Migration probe (12 rows) and posture SQL pasted back; stop conditions checked
- [ ] Restore point recorded

## D. Production backend (O, one at a time, verify after each) - plan steps 3-7
- [ ] Migrations M1-M12 that the probe shows missing, in order (never 0010, never 0015)
- [ ] Expansion seed `supabase/release/prod-eligible-cards-expansion-80.sql` (134 rows, held five absent)
- [ ] Function secrets set (names in plan step 5), `PLANTDEX_EXPANSION=active`, `IDENTIFICATION_COMPARISON` unset
- [ ] Functions deployed individually: delete-account, herbdex-action, seed-packet, identify-plant, redeem-deck-code (not challenge-submit); identity check green
- [ ] Redirect allow-list: add `capacitor://localhost/**`
- [ ] Post-deploy checks and web smoke test; row counts match the BEFORE

## E. Build (Mac)
- [ ] RC-TEST ZIP (already built, Release flags, TEST backend) run through `docs/release/first-find/iphone-acceptance-checklist.md` and the device list in `docs/release/engage/final.md`: camera screen/print/card cases, consent, first find, coins count-up (TEST), reminders, airplane mode, deletion
- [ ] `npm ci`, then `scripts/release/build-ios-release.sh` with `RELEASE_TARGET=prod` (env in plan step 10); Archive, Validate (read the privacy-manifest and push warnings), upload to TestFlight
- [ ] Commit the version bump; tag

## F. Verify on production backend (O)
- [ ] Reviewer account created in the dashboard (auto-confirm); optional pre-populated cards
- [ ] TestFlight pass with that account; payouts still OFF ("coming soon" shown)
- [ ] Decide D3; if ON, set enforcement with a cutoff

## G. Submit and release
- [ ] Review notes and demo credentials entered; screen recording of a real capture attached
- [ ] Submit; answer review questions
- [ ] On release day, last: `select public.set_coin_payouts(true);` then one real capture shows +50 once
- [ ] Monitor function error rate, scan counts vs the 450 cap, and row counts for a day; payout switch off is the first rollback
- [ ] After approval delete the reviewer account

## Always
Never push to `claude/planning-session-61zwro` or `integration` from release work, never put a key, token or password in git, and never switch a flag, payout or enforcement without the owner's explicit yes.
