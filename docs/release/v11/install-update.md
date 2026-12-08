# V1.1 Install the update over the existing app (keep progress)

1. If you have an account, sign in first (Profile). Account progress syncs to Supabase and survives anything.
2. Rebuild as in `docs/release/v1/ios-install.md` (same env flags, TEST Supabase, `NEXT_PUBLIC_EXPANSION=test NEXT_PUBLIC_NATIVE_WRAPPER=on`; run `npm run stage:expansion` first, `git clean -fdq public/cards` after), then `npx cap sync ios` and `npx cap open ios`.
3. In Xcode keep the SAME bundle id (`online.plantdex.app`) and the SAME Team, select your iPhone, press Run. Run replaces the installed app in place.
4. Do NOT delete the app on the phone. Deleting removes the on-device data.
5. Signed-out progress lives in WKWebView storage for `capacitor://localhost` (localStorage/IndexedDB); it persists across an update with the same bundle id. If the phone or Team changes it is a new install and signed-out progress does not carry over.
6. After launching, Collection should show the top bar "Collection 01 · n/45", "Expansion (draft) · n/85". Report anything else as REAL-DEVICE.
