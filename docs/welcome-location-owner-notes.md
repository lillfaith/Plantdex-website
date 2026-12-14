# Welcome flow and location step: what the owner must do before this ships

Branch `coord/welcome-test` (TEST only). Nothing here was run on a physical iPhone.

## What was wrong

The multi-page welcome was never removed. Commit `800e58e8` ("ui: single welcome, cover, hints, garden deep link",
2026-12-07) changed `WelcomeIntro` so that a first open rendered one page (`FirstWelcome`) and the full set of scenes
only rendered when the player tapped "Take the tour" (`requested`). Later commits (`a0afcb68`, the iOS empty start
path fix) were about whether the welcome opened at all and are still correct.

## What was built

Seven pages on first open, all skippable, with Back/Next/Skip (44px or more) and step dots:

1. Welcome (creatures, "Start collecting")
2. Collect the deck: an automatic slideshow of the Home card ring (same five cards, same geometry as the Home page).
   Still under `prefers-reduced-motion`, stops while the tab is hidden, three rounds then rests, Pause/Play button.
3. Location / state (see below)
4. Photograph, check, record
5. Grow your garden
6. Field Board
7. First quest, with the guided walkthrough offer (unchanged)

The old "turn the card over" page was folded into page 2 and removed.

The "seen" flag behaviour is unchanged: `plantdex.welcome.v1:<scope>`, written by every exit, per account scope.

## The location step

`NEXT_PUBLIC_WELCOME_LOCATION=on` enables "Use my location". Unset or anything else is `off`, and then the page only
offers "Choose a state" and says Plantdex does not read location. With the flag off the geolocation code is not in the
exported bundle (checked by a build, see the report).

- The OS prompt only follows a tap, with the explanation on screen first.
- Coarse: `enableHighAccuracy: false`, 8 second timeout, a position at most 5 minutes old, no `watchPosition`.
- Position to state is computed on the device by nearest anchor point (all state capitals plus the largest city of 28
  long or lopsided states, within 450 km). It is NOT a border test. Near a state line it can name the neighbour, so the
  page shows the guess and the player confirms or picks a different state. Nothing is saved until they do.
- Coordinates live only inside one callback. They are not stored, logged, sent, tracked or kept in state. Only the
  confirmed state code is saved, through the existing region store (`selectionForState`), and the existing
  `region_selected` event (no properties) fires.
- Denied, unavailable, timeout, unsupported and "outside the covered states" all fall back to the state picker without a
  nag and never block Next.
- `src/lib/welcome-location.ts` is the only file allowed to mention the geolocation API; `welcome-location.test.ts`
  fails if another source file does, or if it gains any storage, network, logging or analytics.

## You must do these before any build with the flag on goes beyond TEST

1. **Privacy page (`/privacy`)**: it must disclose the one-time coarse location read, that it is converted to a state on
   the device, and that no position is stored or sent. I did not edit `/privacy`, `/terms` or any policy page.
   `legal.test.ts` was not changed.
2. **App Store Connect, App Privacy**: answer Location as **Coarse Location**, collected: **No** if you hold that
   "collected" means leaving the device (the position never leaves it), **not linked to the user**, **not used for
   tracking**. If you take the stricter reading, declare Coarse Location, App Functionality, not linked, not tracking.
   `docs/release/v1-rc/APP-STORE-PRIVACY.md` still says "Location: No" and should be updated to match whichever you choose.
3. **Info.plist**: `NSLocationWhenInUseUsageDescription` was added to `ios/App/App/Info.plist`. A build made from this
   branch carries it even when the web flag is off. If a production or store build is cut from this branch, either keep
   the flag off AND remove the key, or ship both consciously. No location plugin and no background mode were added.
4. **Reconsider the standing rule**: CLAUDE.md and several tests say a region is only ever a choice and no location is
   read. This is a sanctioned exception for onboarding only. CLAUDE.md was not edited; you may want a line recording the exception.
5. **iPhone verification**: the real iOS permission prompt wording, whether WKWebView at `capacitor://localhost` returns
   a position, and Precise/Approximate behaviour were not exercised here.

## Tests changed

- `src/lib/native-wrapper/native-wrapper.test.ts`: "ships no location permission string" now allows exactly
  `NSLocationWhenInUseUsageDescription` and still forbids Always, AlwaysAndWhenInUse, Temporary and `UIBackgroundModes`.
- `src/lib/welcome-tour.test.ts`: scene order is now seven pages; the card-flip assertion was replaced by "no store,
  reducer, progression or supabase reachable" across the scenes, the slideshow and the region page.
- Added `welcome-location.test.ts` and `welcome-pages.test.ts`.
