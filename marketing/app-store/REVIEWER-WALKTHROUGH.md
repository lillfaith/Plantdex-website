# App Review walkthrough (PlantDex V1)

Built from `docs/release/v1-rc/REVIEWER-NOTES.md`, `MODERATION.md` and `BLOCKERS.md`. Draft for the owner; nothing has been entered in App Store Connect.

## 1. Account access
Owner creates ONE reviewer account in the production Supabase dashboard (Authentication > Add user, auto-confirm), because in-app sign-up needs an emailed link that opens Safari, not the app.
Enter the email/password only in App Review Information > Sign-in required. Optionally pre-populate a few discoveries/learned rows with existing card ids so Collection, Garden and Profile are not empty. No hidden demo mode exists. Delete the account after approval from Profile.

## 2. Camera-only collection
A card is earned only by an in-app camera capture of a real plant: Scan > allow camera > photo > the consent notice names the identification service (Pl@ntNet or Plant.id) > candidates with confidence > pick the match and confirm.
Photos chosen from the library, and photos of screens, prints or cards, are identification only: they look a plant up and award no card or coins. No location is read; EXIF/GPS is removed on the device.
How a reviewer can test: (a) photograph any real plant (dandelion, plantain, clover, mint, rose are common), (b) use the pre-populated account to see cards, Garden, research and Profile, (c) use "Identify from library" with any plant photo to see the identification flow end to end. The owner should attach a 60 s recording of a real capture.

## 3. Educational medicinal content
Plant pages show "Traditional use, not proven treatment"; every herb page and /safety carry the safety notice; no plant is stated to be safe to eat or use; identification is a suggestion that may be wrong. The screenshots use "medicinal plants" as a topic only.

## 4. Progression
Discover > Learn > Master per card; XP and levels are derived; Field Research tasks; Field Cards unlock by XP; the Garden mirrors mastery with no timers or chores.

## 5. Field Board (user-generated content, guideline 1.2)
Opt-in only. Display names are filtered on save (client and database; 1-24 characters, no URLs/emails/phones, blocklist). "Report name" on every other player's row (fixed reasons, one per player per day), "Block player" (local to the device), support email shown in-app (bboymont@gmail.com on RC/TEST builds; production address is the owner's decision via PROD_SUPPORT_EMAIL). Reports are reviewed by hand in the Supabase SQL editor within 24 hours (MODERATION.md).

## 6. Coins
In-game counter earned through in-app captures (Card of the Day +50). No purchase path, no cash value, not exchangeable, separate from XP. Open item from BLOCKERS B3: the first-scan agreement wording must match before payouts are enabled.

## 7. Notifications
Optional local reminders only (no push, no remote notification service). Off until the player opts in.

## 8. Account deletion
Profile (tap the avatar badge) > scroll to the bottom > "Delete your account": removes photos, rows and the auth user; data download offered beside it.

## 9. Other review facts
Email/password sign-in only (no third-party login, so no Sign in with Apple requirement); no tracking, ads or analytics; bundled app (no remote page); the Stripe link is removed from the release build.

## Owner must demonstrate on iPhone
* A real capture end to end (camera > identify > confirm > card reveal) as a screen recording for the review notes.
* Sign in with the reviewer account, show Collection, Garden, Profile, the Field Board report/block, and Delete account up to its confirmation step (do not confirm on the reviewer account until approved).
* Confirm on the actual device that notifications ask permission and are optional.
