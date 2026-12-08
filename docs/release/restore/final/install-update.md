# Restore build: install the update over the existing app (keep progress)

Code commit `9c9cf525` (branch restore/final). ZIPs: `/tmp/PlantDex-ios-xcode-restore-9c9cf525.zip` (Xcode) and `/tmp/PlantDexTest-restore-9c9cf525.zip` (web TEST, run `start-iphone-test.command`).

1. Signed in? Account progress syncs to the TEST Supabase project and survives anything. Signed out? Progress lives in WKWebView storage for `capacitor://localhost`.
2. Unzip `PlantDex-ios-xcode-restore-9c9cf525.zip`, `open ios/App/App.xcodeproj`. Wait for the package graph to resolve.
3. Keep the SAME bundle id (`online.plantdex.app`) and the SAME Team as the build you have installed, select your iPhone, press **Run**. Run replaces the installed app in place.
4. Do NOT delete the app on the phone: that removes the signed-out data. A different Team or phone is a new install and signed-out progress does not carry over.
5. Rebuilding yourself (same flags as V1.2): `npm run stage:expansion`; TEST URL + key; `NEXT_PUBLIC_CAMERA_CAPTURE=on NEXT_PUBLIC_SCAN_CONSENT=on NEXT_PUBLIC_CONFIRM_SCAN_RPC=on NEXT_PUBLIC_EXPANSION=test NEXT_PUBLIC_NATIVE_WRAPPER=on npx next build`; `git clean -fdq public/cards`; `npx cap sync ios`.
6. After launch: Home shows the original crest and four companions; Scan has the camera tile on the first screen; Collection shows "Collection 01 n/45" and "Expansion (draft) n/85". Report anything else as REAL-DEVICE.
