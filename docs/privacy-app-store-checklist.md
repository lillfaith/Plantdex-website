# Privacy and App Store checklist for the location features (TEST, for the owner audit)

Branches `coord/welcome-test`, `coord/welcome2-test`. Nothing in App Store Connect was changed (it cannot be from here). Everything below is what the owner must set.
Sources read on 2026-12-14: Apple "App privacy details" (developer.apple.com/app-store/app-privacy-details) and the App Review Guidelines
(5.1.1, 5.1.2, 5.1.5). Re-read them at submission; Apple edits them.

## What the app does (code facts, each pinned by a test)

| Fact | Where |
|---|---|
| Location is read with the web geolocation API only after the player taps "Set up automatically (recommended)" on the welcome's location page, with the reasons already on screen | `src/lib/welcome-location.ts`, `WelcomeRegion.tsx` |
| Coarse request: `enableHighAccuracy: false`, 8 s timeout, no watcher | `welcome-location.ts` |
| Position rounded to 0.1 degree (about 11 km) before anything keeps it | `src/lib/coarse-point.ts` |
| Stored ON THE DEVICE only, per account scope, key `plantdex.home-area.v1:<scope>` (swept by account deletion) | `src/lib/home-area.ts` |
| Sent to our `weather-observations` function (then rounded again and forwarded to api.weather.gov), and, ONLY IF THE HINT IS TURNED ON (off by default, see below), with a scan to our `identify-plant` function as `hint_lat`/`hint_lon` (forwarded to plant.id only) | `station-client.ts`, `scans.ts`, edge functions |
| Never sent when there is no saved area; "Remove" in the profile deletes it | `home-area.ts`, `HomeAreaRow.tsx` |
| Choosing "Choose my area myself", declining, denial, timeout, unsupported: manual state, optional nearby city or typed town. Nothing is gated on location | `WelcomeRegion.tsx` |
| Once-a-day silent refresh only while source is `device` and the permission is ALREADY granted; never prompts | `HomeAreaRefresh.tsx` |
| Nothing server-side stores the point. The weather cache row is keyed by a 0.1 degree cell and has no user, account or device | migration `0026` (NOT applied) |
| No tracking, no ads, no analytics property | `analytics.ts` takes an event name only |
| Whole feature behind build flag `NEXT_PUBLIC_WELCOME_LOCATION` (default off) | `next.config.ts` |

## App Store Connect > App Privacy (what to answer)

Apple defines Coarse Location as lower resolution than 3 decimal places (ours is 1). Apple defines "collect" as transmitting data off the device in a
way that lets you or a third-party partner access it for longer than needed to service the request in real time.

- **Our functions** do not keep the point (weather: the cache cell is a place; identification: not written anywhere). By that definition our own
  handling is not "collection".
- **The plant identification provider (plant.id)** receives the point together with the photographs ONLY WHEN THE HINT IS ON. It is OFF by default
  (see "Identification location hint" below), so by default no point goes to it. If you turn it on, it may retain the point under its own terms; I could
  not verify that, so treat it as collected by a third-party partner from that moment.

Recommended answer (conservative, matches `PrivacyInfo.xcprivacy`):

| Question | Answer |
|---|---|
| Data type | **Location > Coarse Location** |
| Collected? | **Yes** if you turn the identification hint on (the provider may retain it); with the hint off (the default) our own functions keep nothing and only the National Weather Service sees a coarse point, in transit. The conservative answer is still **Yes**, optional feature |
| Linked to the user? | **No** (stored on device only; not attached to the account or sent with a user id to the weather function; confirm with the provider) |
| Used for tracking? | **No** |
| Purposes | **App Functionality** only (not Analytics, not Advertising, not Personalization) |

If you decide the provider does not retain it, the stricter reading is: not collected. The conservative answer is safer and costs nothing. If you
ever sync the home area to the account, change Linked to **Yes** (and update `PrivacyInfo.xcprivacy`, whose entry says so in a comment).

Third-party disclosures to confirm: **plant.id** (receives photographs and, for the first time, a coarse point), **US National Weather Service** (receives
only a coarse point via our function, no identifier; public service). **Supabase** (hosting of our functions) processes the requests in transit.
The existing answers (email, user id, photos, other user content, gameplay content) are unchanged.

## Info.plist and privacy manifest

- `NSLocationWhenInUseUsageDescription` is present and specific: it names the uses (region, local weather and While You Were Away notes), that it only follows "Set up automatically", that it is rounded to about 7 miles and never sold. It does NOT mention identification, because the hint is off; if you turn the hint on, add that use to the string. Review the wording before submission.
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
- 5.1.2(i) third parties: the welcome says the data is never sold and names what the area is for (region, While You Were Away, local weather where the build has it); with the hint off nothing is said about the identification service because nothing goes to it. Check that wording satisfies "explicit permission".
- Withdrawing consent: Profile > Location > Remove, plus the iOS Settings switch.

## Not verified here

Real iOS prompt wording, WKWebView geolocation at capacitor://localhost, `navigator.permissions` support for geolocation in WKWebView (the daily refresh
treats an unknown as "no"), plant.id retention, and anything in App Store Connect.

## Identification location hint: DISABLED by default, pending vendor retention verification

The rounded area (0.1 degree) can accompany a scan to help plant.id, but we cannot verify here how long plant.id (Kindwise) retains a coordinate sent with a
photograph, so it is off in both places and nothing in the app claims that location improves identification:

| Where | Switch | Default | Effect when off |
|---|---|---|---|
| Browser build | `NEXT_PUBLIC_ID_LOCATION_HINT` (`next.config.ts`, literal `off` unless exactly `on`) | off | `scans.ts` never reads the area for a scan; no `hint_lat`/`hint_lon` leaves the phone; the photo-sending sheet says nothing about an area |
| Function | `IDENTIFY_LOCATION_HINT=on` on `supabase/functions/identify-plant` | unset | The function ignores `hint_lat`/`hint_lon` even if a client sends them |

Both must be `on` for a point to reach the vendor. When the build flag is on and the player has a rounded area, the sheet adds: "An approximate area (about 7
miles, not your exact position) is sent with the photos to help the suggestion." (`ProviderConsent.tsx`, `id-location-hint.ts`).

Steps for the owner BEFORE turning it on:

1. Read the current Kindwise / plant.id terms of service, privacy policy and data-processing documentation. Look for: whether request data (images AND
   latitude/longitude) is stored, for how long, whether it is used to train models, whether it is shared, and whether you can opt out or request deletion.
2. If the documentation is silent or unclear, ask Kindwise support in writing: "Do you retain latitude/longitude sent with an identification request? For how
   long? Is it linked to our API key or to any end user?" Keep the answer.
3. Decide the App Store Connect answer: if retained, Coarse Location is **collected** (conservative answer above already says Yes); if provably not retained, the stricter reading applies.
4. Update the `/privacy` Location section for the retention you found (it switches on `NEXT_PUBLIC_ID_LOCATION_HINT` and already carries the sentences about the service keeping what it receives), and add identification to the Info.plist purpose string.
5. Only then set `NEXT_PUBLIC_ID_LOCATION_HINT=on` for the build and `IDENTIFY_LOCATION_HINT=on` on the function, and redeploy both. Test one scan with and without a saved area.

To turn it off again, unset either switch; no data migration is involved (nothing is stored server-side by us).
