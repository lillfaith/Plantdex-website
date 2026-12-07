# Owner decisions parked during the first-find-3 pass

Nothing below blocks the iPhone TEST run. Each is a choice the coordinator did NOT make for you.

1. **Supabase redirect allow-list (TEST dashboard).** For the confirmation and reset emails to bring a player back to `/scan/`, the allow-list needs a wildcard entry for the site's `/account/**` (query strings only match a wildcard). Without it the link still signs the player in and lands on `/account/`; only the return to Scan is lost. For the native app also add `capacitor://localhost` (and note: an emailed link opens Safari, not the app, so the app copy tells the player to come back and sign in). Dashboard-only; not done by this pass.
2. **Default mode on a bare `/account/` visit** is "I have an account" (sign in). A First Find arrival (a returnTo present) defaults to "New here" with the primary "Start collecting". Say if you want create-account to be the default everywhere.
3. **Home sign-in link** (`first-quest-copy.ts`, ui-owned) lacked a returnTo; see the SCR note and the integration log for how it was resolved.
