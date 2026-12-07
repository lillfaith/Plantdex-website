# First Find: single real-iPhone TEST acceptance run

One pass on one real iPhone, TEST project only (`vgjehmwcpavflbfhbbrp`), throwaway account, a real inbox you control. Run it twice, and REPORT THE TWO RESULTS SEPARATELY: **A. Safari** (the tunnel ZIP) and **B. Native iOS app** (Mac build, see `mac-native-runbook.md`). A line can pass in one and fail in the other; do not merge them.

**The point of this run is the first real TEST receipt.** The `receipt_rows` count on TEST is 0 today. One honest camera capture produces the first receipt and costs one identification-provider call; that single call is expected and approved. Do not repeat the capture for the sake of it.

## The path (the only thing that must pass)
1. Home: tap the First Find card ("Sign in to collect" if signed out, else "Find my first plant").
2. If signed out: create the account ("Start collecting"). Confirm the email if the project asks. You land on **Scan** with a clean screen (no result, no photo carried over).
3. Scan: allow the camera (or tap Try again after allowing it in Settings), take **one** whole-plant photo with the in-app camera.
4. Continue, then the photo-consent screen (names the provider): **accept**. Identify runs.
5. Choose the matching card and **confirm**. One verified card award, the celebration, the badge.
6. "See <Plant> grow": the matching **Garden** plant opens (planted tile highlighted).

Library photos only identify and never collect; check that too (one line below).

## Record per run (Safari | Native)
| # | Check | Safari | Native |
|---|-------|--------|--------|
| 1 | First launch: one welcome, no flash of Home first | | |
| 2 | Home First Find card -> sign-in link returns to Scan after sign-in | | |
| 3 | Create account ("Start collecting"), mode switch to "I have an account" works | | |
| 4 | **FF-EMAIL**: confirmation email arrives and tapping the link completes sign-in (pass even if it opens Safari) | | |
| 5 | **FF-RETURN**: the link/sign-in lands on Scan, not a generic account page. Web: expected PASS. Native: the email link opens Safari, not the app (no universal link yet): expected FAIL, then sign in inside the app and confirm Scan is reached | | |
| 6 | Camera: Deny shows a way back; Allow in Settings then Try again opens the camera | | |
| 7 | One photo is enough; extra angles optional | | |
| 8 | Consent names one provider; "Not now" uploads nothing | | |
| 9 | Identify result in 2-5 s; photo visible before the wait | | |
| 10 | Confirm: **one** award, +XP matches the card, first-find badge | | |
| 11 | Same photo again: no second reward | | |
| 12 | "See <Plant> grow" opens the matching Garden plant | | |
| 13 | Library photo: identify only, no collect offer | | |
| 14 | Keyboard open on sign-in/create: field visible, nothing under the bottom nav | | |
| 15 | Force-quit and reopen: collection and Garden unchanged | | |

## After the run
- Delete the test account (Profile > Delete your account).
- Report: iOS version, Safari result column, Native result column, and whether `receipt_rows` is now 1.
- FF-EMAIL and FF-RETURN are separate: an email that signs you in but opens the wrong place is a PASS for FF-EMAIL and a FAIL for FF-RETURN.

The longer general checklist is `docs/release/v1-real-device-checklist.md`; this file is the short run for the first-find build.
