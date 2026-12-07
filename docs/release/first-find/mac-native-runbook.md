# Native iOS build of first-find-3 (Mac, TEST only)

SEPARATE from the Safari/tunnel ZIP. Needs a Mac with Xcode 16+, Node 22, and an iPhone (the simulator has no camera). Bundle id `online.plantdex.app`. TEST Supabase project only; never the production ref, never a service key.

```bash
git fetch origin
git checkout <integrated commit>          # preview/first-find-3 at the SHA printed in the ZIP's README
npm ci
export NEXT_PUBLIC_SUPABASE_URL=https://vgjehmwcpavflbfhbbrp.supabase.co
export NEXT_PUBLIC_SUPABASE_ANON_KEY=<TEST publishable key from the dashboard>
NEXT_PUBLIC_NATIVE_WRAPPER=on NEXT_PUBLIC_CAMERA_CAPTURE=on NEXT_PUBLIC_SCAN_CONSENT=on \
  NEXT_PUBLIC_CONFIRM_SCAN_RPC=on npx next build      # out/ ; do NOT set GITHUB_PAGES or SITE_DOMAIN
npx cap sync ios
npx cap open ios   # Signing & Capabilities: set Team; confirm bundle id online.plantdex.app; run on the iPhone
```

## What to expect (and record separately from Safari)
- **FF-EMAIL** (email confirmation completes sign-in) and **FF-RETURN** (the app reopens on Scan) are two checks. The app's origin is `capacitor://localhost`, which an email client cannot open: the confirmation link opens **Safari**, so FF-RETURN from an email is expected to FAIL until an owner decision on universal links or a URL scheme. In the app the sign-up notice says exactly this: confirm in the browser, then come back and sign in. Sign-in inside the app (no email step) returns to Scan.
- Supabase redirect allow-list (owner, dashboard) should contain `capacitor://localhost/**` and the web origin with an `/account/**` wildcard; see `owner-decisions.md`.
- Camera: Deny shows a route to Settings > Plantdex > Camera; after allowing, Try again opens the camera.
- Do not run the TestFlight archive from this build.

Then run `iphone-acceptance-checklist.md`, native column.
