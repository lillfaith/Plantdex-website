# Privacy and App Store checklist for the location features (TEST, for the owner audit)

Branch `coord/welcome-test`. Nothing in App Store Connect was changed (it cannot be from here). Everything below is what the owner must set.
Sources read on 2026-12-14: Apple "App privacy details" (developer.apple.com/app-store/app-privacy-details) and the App Review Guidelines
(5.1.1, 5.1.2, 5.1.5). Re-read them at submission; Apple edits them.

## What the app does (code facts, each pinned by a test)

| Fact | Where |
|---|---|
| Location is read with the web geolocation API only after the player taps "Allow location", with the reasons already on screen | `src/lib/welcome-location.ts`, `WelcomeRegion.tsx` |
| Coarse request: `enableHighAccuracy: false`, 8 s timeout, no watcher | `welcome-location.ts` |
| Position rounded to 0.1 degree (about 11 km) before anything keeps it | `src/lib/coarse-point.ts` |
| Stored ON THE DEVICE only, per account scope, key `plantdex.home-area.v1:<scope>` (swept by account deletion) | `src/lib/home-area.ts` |
| Sent to our `weather-observations` function (then rounded again and forwarded to api.weather.gov), and with a scan to our `identify-plant` function as `hint_lat`/`hint_lon` (forwarded to plant.id only) | `station-client.ts`, `scans.ts`, edge functions |
| Never sent when there is no saved area; "Remove" in the profile deletes it | `home-area.ts`, `HomeAreaRow.tsx` |
| Declining, denial, timeout, unsupported: manual state, optional nearby city or typed town. Nothing is gated on location | `WelcomeRegion.tsx` |
| Once-a-day silent refresh only while source is `device` and the permission is ALREADY granted; never prompts | `HomeAreaRefresh.tsx` |
| Nothing server-side stores the point. The weather cache row is keyed by a 0.1 degree cell and has no user, account or device | migration `0026` (NOT applied) |
| No tracking, no ads, no analytics property | `analytics.ts` takes an event name only |
| Whole feature behind build flag `NEXT_PUBLIC_WELCOME_LOCATION` (default off) | `next.config.ts` |

## App Store Connect > App Privacy (what to answer)

Apple defines Coarse Location as lower resolution than 3 decimal places (ours is 1). Apple defines "collect" as transmitting data off the device in a
way that lets you or a third-party partner access it for longer than needed to service the request in real time.

- **Our functions** do not keep the point (weather: the cache cell is a place; identification: not written anywhere). By that definition our own
  handling is not "collection".
- **The plant identification provider (plant.id)** receives the point together with the photographs and may retain it under its own terms. I could not
  verify its retention. Until you have, treat it as collected by a third-party partner.

Recommended answer (conservative, matches `PrivacyInfo.xcprivacy`):

| Question | Answer |
|---|---|
| Data type | **Location > Coarse Location** |
| Collected? | **Yes** (because of the identification provider), optional feature |
| Linked to the user? | **No** (stored on device only; not attached to the account or sent with a user id to the weather function; confirm with the provider) |
| Used for tracking? | **No** |
| Purposes | **App Functionality** only (not Analytics, not Advertising, not Personalization) |

If you decide the provider does not retain it, the stricter reading is: not collected. The conservative answer is safer and costs nothing. If you
ever sync the home area to the account, change Linked to **Yes** (and update `PrivacyInfo.xcprivacy`, whose entry says so in a comment).

Third-party disclosures to confirm: **plant.id** (receives photographs and, for the first time, a coarse point), **US National Weather Service** (receives
only a coarse point via our function, no identifier; public service). **Supabase** (hosting of our functions) processes the requests in transit.
The existing answers (email, user id, photos, other user content, gameplay content) are unchanged.

## Info.plist and privacy manifest

- `NSLocationWhenInUseUsageDescription` is present and specific: it names the uses (region, weather notes, identification), that it is on tap, and that it is rounded to about 7 miles. Review the wording before submission.
- No `NSLocationAlways...`, no `UIBackgroundModes`, no location plugin.
- `PrivacyInfo.xcprivacy` gained `NSPrivacyCollectedDataTypeCoarseLocation`: Linked false, Tracking false, Purpose App Functionality.
  `NSPrivacyTracking` stays false and no tracking domains were added.

## App Review Guidelines, point by point

- 5.1.1(i)/5.1.2(i): the privacy policy (`/privacy`, section Location) now discloses what, why, where it goes, retention and how to turn it off. The
  page and code are checked against each other by `legal.test.ts`. You still owe the policy URL in App Store Connect.
- 5.1.1(ii) and 5.1.5: consent is asked in context, after an on-screen explanation, before collecting or transmitting; the purpose string is specific.
- 5.1.1(iii) data minimisation: coarse only, rounded, no track, no background mode.
- 5.1.1(iv) and 5.1.2(i): the app works fully when location is declined; the fallback is manual state and town, which Apple names as the model alternative.
  Nothing requires location.
- 5.1.2(i) third parties: the welcome says the point goes to the weather and plant-identification services. Check that wording satisfies "explicit permission".
- Withdrawing consent: Profile > Location > Remove, plus the iOS Settings switch.

## Not verified here

Real iOS prompt wording, WKWebView geolocation at capacitor://localhost, `navigator.permissions` support for geolocation in WKWebView (the daily refresh
treats an unknown as "no"), plant.id retention, and anything in App Store Connect.
