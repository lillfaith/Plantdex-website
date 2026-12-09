# App Review notes and reviewer access (recommendations)

Draft for the owner, 2026-12-09. Nothing here has been entered in App Store Connect. No account has been created by this work.

## 1. Demo account: recommended approach

Apple needs a working sign-in (guideline 2.1) and a way to see the core loop without leaving the building.

1. **Owner creates one reviewer account on production** in the Supabase dashboard (Authentication > Add user, "Auto Confirm User"), after `PRODUCTION-DEPLOYMENT-PLAN.md` step 6.
   Why in the dashboard: an in-app sign-up needs an emailed link, and that link opens Safari, not the app (`BLOCKERS.md` section 5), so a reviewer could not finish it.
2. Put the email and password only in App Store Connect > App Review Information > Sign-in required. Never in git, a doc or chat.
3. **Optional pre-population**, owner via the production SQL editor while discovery enforcement is OFF: a handful of `discoveries`/`learned` rows for that user so the
   Collection, Garden and Profile are not empty on first open. Pre-populating is a data choice for the owner; this work wrote none. Rows must use existing card ids only.
4. Do not give the reviewer any capability a player does not have. No hidden "demo mode" exists, and none should be added for review.
5. After approval, delete the reviewer account through `/profile` (this also exercises the deletion path once more).

## 2. How collecting works (for the notes field)

* A new card is earned by an **in-app camera capture** of a real plant: Scan > allow the camera > take a photo (one whole-plant photo is enough; more angles are optional and help accuracy only)
  > a notice names the identification service (Pl@ntNet or Plant.id) and asks to send the photo > Plantdex suggests candidates with a confidence > the player picks the matching card and confirms.
* **Photos chosen from the library are identification only.** They look a plant up; they do not earn a card or coins.
* Identification is a suggestion from a third-party service and may be wrong; the app says so and never states a plant is safe.
* No location is read or stored. Camera metadata (EXIF/GPS) is removed on the device before anything is sent.
* A suspected screen, print or card photo asks for one more angle and, if it still looks like one, identifies without awarding.

**Testing without a plant at hand.** There is no way to earn a card from the library, by design. A reviewer can (a) photograph any real plant of the 54 base or 80 expansion species
(for example dandelion, broadleaf plantain, red clover, white clover, mint or a rose are common lawn and garden plants; the species list is on the Collection tab), (b) use the pre-populated account
to see cards, the Garden, research and the profile, and (c) use "Identify from library" with any plant photo to see the identification flow end to end (result and "not a find" wording).
Suggest the owner attach a 60-second screen recording of a complete capture to the review submission.

## 3. Wording to include in the review notes

> PlantDex is a plant-collecting game: players photograph real plants with the in-app camera, an identification service suggests a species, and confirming a match unlocks a digital
> card. Library photos are identification only. Sign in with the reviewer account in Sign-in information. Collection, Garden, Research and Profile work without leaving the app; the camera
> capture needs a real plant (see the attached recording). PlantDex shows educational information about plants and traditional uses. It is not medical advice, no plant is stated to be safe to
> eat or use, and every plant page and the Safety page carry that notice. Coins are an in-game counter earned only through in-app captures: they cannot be purchased, have no monetary value
> and cannot be exchanged. Account deletion: Profile (tap the avatar badge at the top of any page), scroll to the bottom, "Delete your account". There is no Sign in with Apple because
> sign-in is email and password only, with no third-party login. The app does not track users, uses no advertising and collects no location.

## 4. Review-sensitive facts (so the notes stay true)

| Topic | Fact | Where |
|---|---|---|
| Medical information (1.4.1) | Traditional use is labelled non-claim; `SafetyNotice` on every herb page; full text on `/safety`. Expansion hazards carry species-specific cautions; the five cards without one are held. | `CLAUDE.md`, `docs/release/expansion/activation-report.md` |
| Virtual currency (3.1.1) | Coins: no purchase path, no cash value, separate from XP. **The first-scan agreement still says no currency exists (BLOCKERS B3): fix before payouts are switched on.** | `src/lib/coins.ts`, 0022 |
| UGC (1.2) | Opt-in Field Board shows chosen display names to other players, with no filter or report path (B8). Decide before submission. | `BLOCKERS.md` |
| Account deletion (5.1.1(v)) | In-app, irreversible, removes photos, rows and the auth user; data export offered beside it. | `AccountDataSection.tsx`, `delete-account` |
| 4.2 minimum functionality | Native camera, haptics and local notifications; bundled app, no remote page (`capacitor.config.ts` has no `server.url`). | `capacitor.config.ts` |
| External purchase (3.1.3 / physical goods) | The release build removes the Stripe link; the in-app shop shows "not on sale yet". | `build-ios-release.sh` |
| Push | None. Local reminders only, optional. | `native-notifications.ts` |

## 5. Age rating (recommended answers, owner to confirm in the questionnaire)

| Topic | Answer | Why |
|---|---|---|
| Violence, sexual content, profanity, horror, gambling, contests, alcohol/tobacco/drugs | None | The content is plants, cards and games. "Drugs" content: none; some plants have traditional-use text, no consumption encouragement. |
| Medical or wellness topics | Infrequent / mild, informational | Traditional-use information with disclaimers; no treatment claims. |
| Unrestricted web access | No | No in-app browser; the Discord invite and policy links open outside the app. |
| User-generated content / messaging | Display names on the opt-in board only; no chat, no free posting | Revisit with B8. |
| In-app purchases / loot boxes | None | Coins cannot be bought. |
| Expected rating | 4+ (likely), or 9+ if the medical-topics answer raises it | Apple computes it from the answers. |

## 6. Store listing items the owner supplies (not in the repo)

App name and subtitle, description, keywords, support URL and contact email, marketing URL, screenshots at Apple sizes (`scripts/ios-appstore-screenshots.mjs` exists; the
engage screenshots are mocked-network), category (Games or Education: owner), copyright, and the privacy policy URL `https://plantdex.online/privacy/`.
