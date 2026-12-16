# One guest card before sign-up — design for owner review (NOT built)

Request: a signed-out player's first identification earns a card; the second tells them to create an
account, and the collected card transfers into it.

## Why this is not a client-only change
- A new card unlocks only from an in-app camera capture with a server receipt (`claim_discovery`).
  Receipts, capture sessions and the discovery trigger are all keyed to an `auth.users` id.
- `import-local-progress.ts` deliberately never writes local discoveries to the server (owner security
  decision). A card kept only on the device cannot "transfer" without reversing that decision, and would
  be refused once capture enforcement is switched on.

## Recommended design: Supabase anonymous sign-in, upgraded in place
1. First camera scan while signed out: `supabase.auth.signInAnonymously()` gives a real user id. The
   existing capture, receipt, claim and discovery path runs unchanged, so the card is server-verified.
2. Second scan: if the session is anonymous and already holds one card, show "Create an account to keep
   collecting. Your first card comes with you."
3. Sign-up uses `updateUser({ email, password })` on the same session, so the user id is unchanged and the
   card, XP and sightings are already on the account. Nothing is copied.

## Needed before building (owner)
- Dashboard: enable "Allow anonymous sign-ins" on TEST, then production. Add CAPTCHA/rate limit.
- Abuse: reinstalling gives one card per anonymous user. Limit by device scan quota (`SCAN_QUOTA_SALT`
  buckets already exist) and prune anonymous users that never upgrade.
- Code audit: many screens treat "has a user" as "signed in" (profile, leaderboard, account deletion,
  email shown). Each needs an `is_anonymous` check. Free-tier discovery limit (0008) must allow 1.
- App Store privacy answers: anonymous account identifier collected.
