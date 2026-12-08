# V1.1 iPhone walkthrough (REAL-DEVICE checks for the owner)

Build: `/tmp/PlantDex-ios-xcode-v11-402a3862.zip` (TEST backend, expansion test, camera flags on). Install over the old app per `install-update.md`; sign in first.

Priority order (stop at the first failure and send a screenshot):
1. **Status bar**: Home, Collection, Scan, Garden, Explore, Field Pass, Board. No heading or back link sits under the clock/battery.
2. **Sideways**: drag horizontally on Home, Collection, Field Pass, Board. The page must not move; no cut-off text on the left or right; nav shows all five labels ("Explore" whole).
3. **Home indicator**: nav labels (Scan/Garden/Explore) and the raised Scan key are fully visible above the bar, on every tab.
4. **Scan**: no "(test)" text anywhere. Tap the camera: permission prompt; deny, then Settings > Plantdex > Camera, come back: the block clears. Take a photo: haptic tap, preview, retake, Identify. Airplane mode then Identify: a clear retry message.
5. **Match**: a matched scan gives a light haptic; confirming a find shows the discovery celebration once; scanning the same plant again awards nothing.
6. **Collection**: top bar shows "Collection 01 · n/45", "Expansion (draft) · n/85", "n of 130 across all collectible cards"; tapping Expansion jumps to the 85. 9 Field Cards still present.
7. **First-time Home and Garden**: one clear next action each (Scan a plant); returning Home shows the next-card goal.
8. **Keyboard**: focus the email field on the sign-in form: nav hides, field stays visible.

Server (TEST only, not applied): collecting an expansion card with an account needs 0020, the seed and the function redeploy; see `expansion-report.md`. Browsing needs none.
