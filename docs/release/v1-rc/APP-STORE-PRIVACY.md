# App Store privacy: recommended answers (from what the code actually does)

Branch `release/v1-rc`. Written 2026-12-09 from the sources named in each row. The owner submits the answers in App Store Connect; these are recommendations, and
anything marked CONFIRM needs the owner (or counsel) before submission. The privacy policy URL is `https://plantdex.online/privacy/`; it must stay consistent with
the answers below (`src/lib/legal.test.ts` already pins it against the code).

## 1. Headline answers

| Question | Answer | Basis |
|---|---|---|
| Do you or your third-party partners collect data from this app? | **Yes** | Account, photos, user content and gameplay records go to Plantdex's backend (Supabase). |
| Is any data used to **track** you (ATT)? | **No** | No advertising SDK, no data broker, no cross-app/site linking. `track()` has no property argument (`src/lib/analytics.ts`). No `NSUserTrackingUsageDescription`; no ATT prompt needed. |
| Tracking domains | none | `NSPrivacyTrackingDomains` is empty. |
| Is the data linked to the user's identity? | **Yes, all collected types** | Every row is keyed by the account's `user_id` and removed by `delete-account`. |
| Third-party SDKs with their own manifest | Capacitor core only | `node_modules/@capacitor/ios/Capacitor/Capacitor/PrivacyInfo.xcprivacy`. Camera, haptics, local-notifications plugins use no required-reason API (grep). |

## 2. Data types

Purpose for every row: **App Functionality**. Not used for advertising, analytics, personalisation by a third party or tracking.

| Apple category | Collected? | Linked | What exactly (source) |
|---|---|---|---|
| Contact info: **Email address** | Yes | Yes | Sign-up/sign-in (`src/components/auth`). Supabase Auth. |
| Identifiers: **User ID** | Yes | Yes | Supabase user id; also the player's chosen display/screen name if they set one (`profiles`, and the opt-in Field Board, `leaderboard_participants`). |
| User content: **Photos or videos** | Yes | Yes | (a) Sighting photographs a player saves (private `sighting-photos` bucket, path `{user_id}/...`); (b) photos sent for identification are re-encoded on device (EXIF/GPS dropped, `prepareImage` has no passthrough) and sent to Plantdex's `identify-plant` function, which forwards them to **Pl@ntNet or Plant.id (Kindwise)**. A scan row may reference a stored photo path. Sent only after the in-app consent (`NEXT_PUBLIC_SCAN_CONSENT=on`, wording v2). |
| User content: **Other user content** | Yes | Yes | Journal notes, sighting dates, free-text region on a sighting, seed-shelf finds (`sightings`, `seed_shelf`). |
| **Gameplay content** | Yes | Yes | Discoveries, learned/mastered, research completions, achievements, coin ledger, scan history and capture receipts (`discoveries`, `learned`, `mastered`, `research_completions`, `unlocked_achievements`, `coin_ledger`, `scans`, `capture_receipts`). Coins have no monetary value. |
| Location (precise or coarse) | **No** | | No geolocation call anywhere (`grep geolocation` in `src`: only a comment in `sightings.ts` saying there is none). No `NSLocation*` key. Camera EXIF GPS is stripped before anything leaves the device. The free-text region is a typed note, not device location. |
| Usage data (product interaction, advertising data) | **No** | | The release build unsets the Plausible script id, so the binary sends no analytics (`build-ios-release.sh`). Web builds use cookieless Plausible with event names only; that is the web's disclosure, not the app's. CONFIRM if the owner ever sets the id for the app. |
| Diagnostics (crash, performance) | **No** | | No crash or performance SDK. (Apple's own TestFlight/App Store crash reports are Apple's.) |
| Purchases, financial info | **No** | | No in-app purchase. The physical deck is sold on Stripe's own page; the release build removes the Stripe link. Coins cannot be bought. |
| Contacts, browsing history, search history, health and fitness, sensitive info, device ID, other data | **No** | | Plant "traditional use" text is content, not collected health data. |

**CONFIRM (judgment calls).** (1) *IP address.* The backend necessarily receives the caller's IP. For signed-out scans it is used only inside a per-day salted
SHA-256 bucket for the rate limit (`identify-plant`, `anonBucket`), not stored raw. Not declared as a collected type; counsel should confirm. (2) *Display name* is
declared under User ID; if the owner prefers, add "Name" with the same attributes. (3) *Field Board:* opt-in standings publish a display name, a region at state scale and counts to
other players. That is a user-content disclosure and also raises guideline 1.2 (`BLOCKERS.md` B8).

## 3. `PrivacyInfo.xcprivacy` (added in this branch)

`ios/App/App/PrivacyInfo.xcprivacy`, referenced by the App target's Resources phase (verified by the release script). It declares: `NSPrivacyTracking = false`,
no tracking domains, **no accessed-API reasons** (the app's own Swift code uses none; `AppDelegate.swift`/`SceneDelegate.swift` contain no `UserDefaults`, file-timestamp
or boot-time call), and the five collected types above (Email address, User ID, Photos or videos, Other user content, Gameplay content), each `Linked = true`,
`Tracking = false`, purpose `AppFunctionality`. If the owner changes an answer in section 2, change this file in the same edit.
Not validated by Xcode (no Mac here): run Product > Archive > Validate App and read any manifest warning.

## 4. Permission strings (`ios/App/App/Info.plist`)

| Key | Present | Text |
|---|---|---|
| `NSCameraUsageDescription` | yes | "Plantdex uses the camera so you can photograph a plant you are looking at and get an identification suggestion. Photos are not kept unless you save a sighting." Optional improvement: add that the photo is sent to an identification service when the player agrees. |
| `NSPhotoLibraryUsageDescription` | yes | "Plantdex reads a photo you choose from your library so it can suggest what plant it shows. It reads only the photo you pick." |
| Notifications | none needed | Local notifications need no Info.plist key; the OS asks at runtime and the app asks right after the first discovery celebration closes (one line, then the OS prompt; no in-app confirm step). |
| Location, microphone, contacts, tracking, Face ID | none | not used |
| `ITSAppUsesNonExemptEncryption` | `false` | HTTPS only (exempt) |

## 5. What `/privacy` should also say (owner/legal; the page is human-owned)

* Mention the iOS app: data is the same as the web; the app bundles its pages locally (the GitHub Pages sentence does not apply inside the app).
* Local reminders: scheduled on the device from the server's card of the day; nothing about them is sent to Plantdex or Apple beyond the OS's own handling.
* Coins ledger is already described (line "Coins" in `src/app/privacy/page.tsx`).
