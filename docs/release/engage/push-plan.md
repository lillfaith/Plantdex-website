# Remote push: plan only (NOT activated, nothing created)

Today notifications are LOCAL: the app schedules them on the device from the player's own state (`src/lib/notifications`). That covers every category the owner asked for, needs no server, sends no device identifier anywhere, and works offline. Remote push is only worth building for things the device cannot know on its own (for example "someone passed you on the Field Board" at the moment it happens).

## State of the repo
- `@capacitor/push-notifications` 8.1.3 is installed and SPM-synced, and imported nowhere (`notifications-guards.test.ts` fails if it is). Registration is never called, so no token is requested.
- No `aps-environment` entitlement exists in the Xcode project and none is added here.

## What activation needs (owner and coordinator actions)
1. Apple Developer: an APNs authentication key (.p8) with its Key ID and Team ID, for bundle id `online.plantdex.app`. Store them as Supabase function secrets, never in the repo.
2. Xcode: enable the Push Notifications capability (adds `aps-environment`; `development` for TEST builds, `production` for release) and Background Modes > Remote notifications only if silent pushes are wanted (not planned).
3. Client: after the existing contextual permission yes, call `PushNotifications.register()`, listen for `registration`, and send the token to the server. Reuses the same one-time ask; no second prompt.
4. Table (migration, coordinator lane): `device_push_tokens(user_id uuid references auth.users on delete cascade, token text, platform text, created_at timestamptz)`, primary key `(user_id, token)`, RLS select/insert/delete for `auth.uid() = user_id`, NO update policy (re-register = delete + insert, matching every other table but `profiles`).
5. Export and deletion: add the table to `USER_TABLES` in `supabase/functions/delete-account` and to `export-account-data.ts`; `account-security.test.ts` already fails if they diverge. Token rows are deleted before the auth user.
6. Sender: an edge function `send-push` (service-role, no request body trusted, invoked by a scheduled workflow, not by clients). It builds each message from the same pure content builders where possible and must obey the same truthfulness rules: a leaderboard push may only come from the real standings function and only for opted-in players; nothing says "spotted" or "nearby".
7. Preferences: server-side sending must respect the player's category toggles, quiet hours and daily cap, so those preferences would then need a synced copy (migration; see the local-only note in requests.md).
8. Privacy page: disclose the token, its purpose and deletion, and update `legal.test.ts`.
9. Payload: only an allow-listed `route` (`isAllowedRoute`) and a notification id; no personal data in the payload.

## Not planned
No marketing pushes, no re-engagement sequences keyed to inactivity, no countdown or scarcity wording.

## Xcode and Info.plist notes for local notifications (today)
Local notifications need no Info.plist key and no entitlement. The OS permission prompt text is system-provided. Delivery needs a real device or simulator build (REAL-DEVICE checklist in `docs/release/engage/b-checklist.md`).
