# PlantDex iOS: install the TEST build on your iPhone (Xcode)

TEST backend only (`vgjehmwcpavflbfhbbrp`). Production is never involved. Linux cannot build iOS, so nothing here has been compiled or run in Xcode yet: **the first Xcode build is untested** (label: NOT RUN on iOS). Everything below is the exact path; if Xcode reports an error, send the first red line.

## What you need (genuinely missing until you have them)

| Item | Status |
|---|---|
| A Mac with **Xcode 26 or newer** (Capacitor 8 requires the current Xcode; install from the Mac App Store) | owner |
| An **Apple ID**. A free Apple ID can install on your own iPhone for 7 days. TestFlight and the App Store need the paid **Apple Developer Program** | owner |
| Your **Apple Team** (Xcode > Settings > Accounts > sign in) | owner |
| **Bundle id**: `online.plantdex.app` is set in the project. A free team may refuse it if it is taken, then use `online.plantdex.app.test` (any unique id) for TEST. For TestFlight/App Store the id must be registered in the Developer portal (Certificates, Identifiers & Profiles > Identifiers) and cannot change after first submission | owner |
| iPhone on iOS 15 or newer, USB cable, Developer Mode on (Settings > Privacy & Security > Developer Mode, restart) | owner |
| **Distribution certificate / provisioning profile**: Xcode creates development ones automatically (Automatic signing). Distribution ones are only needed for TestFlight; Xcode creates those too when you Archive with a paid team | owner |

## Quick path (no Node needed): the ZIP

The ZIP `PlantDex-ios-xcode-<sha>.zip` contains `ios/` (Capacitor project with the built TEST web app already copied in), `node_modules/@capacitor/{camera,haptics}` (the two Swift packages the project references by relative path), `capacitor.config.ts` and `package.json`.

```bash
cd ~/Downloads
unzip PlantDex-ios-xcode-*.zip -d PlantDex-ios
cd PlantDex-ios/*/
open ios/App/App.xcodeproj
```

In Xcode:

1. Wait for "Resolving Package Graph" to finish (needs internet once; it fetches `capacitor-swift-pm` from GitHub).
2. Click the blue **App** project in the left sidebar > target **App** > **Signing & Capabilities**.
3. Tick **Automatically manage signing**. **Team**: choose your team ("your name (Personal Team)" for a free Apple ID).
4. **Bundle Identifier**: leave `online.plantdex.app`, or change to a unique one (see above). The Supabase allow-list below does not depend on it.
5. Plug in the iPhone, unlock it, tap **Trust This Computer**. In the top bar pick your iPhone as the run destination (not a Simulator: the Simulator has no camera).
6. Press **Run** (play button, Cmd+R). The first build takes a few minutes.
7. If the iPhone says "Untrusted Developer": on the phone, Settings > General > VPN & Device Management > (your Apple ID) > Trust, then open Plantdex again.
8. Allow the camera when asked. If you pressed Don't Allow: Settings > Plantdex > Camera.

## Rebuilding the web part yourself (only if you changed code; needs Node 22)

```bash
git fetch origin && git checkout rc/v1-a        # or the branch/sha you were given
npm ci
export NEXT_PUBLIC_SUPABASE_URL="https://vgjehmwcpavflbfhbbrp.supabase.co"   # TEST only
export NEXT_PUBLIC_SUPABASE_ANON_KEY="<TEST anon key from the owner's secure store>"
NEXT_PUBLIC_CAMERA_CAPTURE=on NEXT_PUBLIC_SCAN_CONSENT=on NEXT_PUBLIC_CONFIRM_SCAN_RPC=on \
NEXT_PUBLIC_NATIVE_WRAPPER=on npx next build    # writes out/. Do NOT set GITHUB_PAGES or SITE_DOMAIN
npx cap sync ios                                # copies out/ into ios/App/App/public, refreshes plugins
npx cap open ios                                # opens Xcode
```

Check that no production ref is inside the app: `grep -rl vygiamigomwlvnwkryyl out || echo clean`.

## Supabase TEST: redirect allow-list (owner dashboard action, not done)

Inside the app the web origin is `capacitor://localhost` (Capacitor's default iOS scheme; the earlier custom scheme override was removed so this is what runs). `src/lib/auth-redirect.ts` builds links from `window.location.origin` with an empty base path. In the **TEST** project: Authentication > URL Configuration > Redirect URLs, add:

```
capacitor://localhost/**
```

**Known limit (owner decision):** an emailed confirmation or password-reset link opens in Safari, which cannot open `capacitor://localhost`. In the app, test with email + password on a TEST project with "Confirm email" off, or accept that confirmation/reset links do not complete in-app. Fixing it needs universal links (an `apple-app-site-association` file on plantdex.online plus an Associated Domains entitlement); deliberately not built.

## Stored data under the app

WKWebView storage (localStorage, IndexedDB) lives under the `capacitor://localhost` origin, separate from Safari and from `plantdex.online`. A player's web progress is **not** visible in the app until they sign in (account data syncs from Supabase). Signed out inside the app, progress stays on the phone and is removed if the app is deleted. Existing web players are unaffected.

## What the project already has

- Camera usage string (`NSCameraUsageDescription`) and photo library string (`NSPhotoLibraryUsageDescription`, used by "Identify from library", identify only).
- iPhone only (`TARGETED_DEVICE_FAMILY = 1`), portrait only, minimum iOS 15.
- Native camera plugin and one light haptic (`@capacitor/camera`, `@capacitor/haptics`), active only when `NEXT_PUBLIC_NATIVE_WRAPPER=on`.
- HTTPS only (App Transport Security default; TEST Supabase is HTTPS). No `server.url`: the app runs its bundled pages.
- Safe areas handled by the web layout (`viewportFit: cover`, `env(safe-area-inset-*)`); `contentInset: never`.
- Launch screen: plum background with the draft icon; web view background plum (no white flash). App icon: the **DRAFT** 1024px icon (`docs/release/app-store/app-icon-1024-DRAFT.png`), fine for TEST, replace before the App Store.
- No keyboard plugin is installed (none was a dependency; none added). Check form fields (sign in, journal note) with the keyboard open on the device.

## TestFlight path (needs a paid Apple Developer account)

1. Register the bundle id and create the app in App Store Connect (My Apps > + > New App; text in `docs/release/app-store/submission-pack.md`).
2. Xcode: destination **Any iOS Device (arm64)**, **Product > Archive**.
3. Organizer: **Distribute App > TestFlight & App Store > Upload**.
4. App Store Connect > TestFlight: add yourself as an internal tester, install via the TestFlight app. Internal testing needs no review; external testers need Beta App Review.
5. A TEST-backend build is for testing only. A store build is a separate build with the production backend, after the production checklist in the submission pack.

## TEST database migrations (coordinator adds the SQL steps from lane B here)

```
(pending: lane B / coordinator. Do not apply anything to production.)
```

## After it runs

Walk `docs/release/v1-real-device-checklist.md` and the REAL-DEVICE rows of `docs/release/v1/acceptance-matrix.md`. Report any failure with a screenshot and the step.
