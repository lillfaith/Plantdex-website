# Checks the owner runs on PRODUCTION first (all read-only)

Why: there is no migration ledger on production, so the only way to know what it already has is to look. Nothing here changes anything. Paste every result back exactly as shown.

## Part A. Seven read-only workflows (GitHub -> Actions -> pick the workflow -> Run workflow -> project = production `vygiamigomwlvnwkryyl`)
Run them in this order and paste each run's log:
1. **Release checkpoint (read-only)**: the "before" record: deployed functions and versions, backup/PITR posture, row counts.
2. **Edge function identity (read-only)**
3. **Check the function secrets**: names only, never values.
4. **Check Supabase auth config**: Confirm email, redirect URLs, sign-up.
5. **Check the collection entitlements**
6. **Check the Supabase token**
7. **Check the live site** (leave the input blank)
Do **not** run `run-migration`, `deploy-function`, `deploy`, `live-confirm-scan`, `comparison-account` or `ingest-species`.

## Part B. Two SQL queries (Supabase production -> SQL Editor)
Open `supabase/release/production-readonly-probe.sql`. Paste **Query 1** alone, run it, copy the table. Paste **Query 2** alone, run it, copy the single JSON cell. Both are SELECTs.

## Part C. Three dashboard looks (production project)
1. Authentication -> Emails -> SMTP Settings: is custom SMTP enabled, which host, which sender address? (Do not paste the password.)
2. Authentication -> Rate Limits: the "Rate limit for sending emails" number.
3. Project Settings -> Database -> Backups: is there a daily backup or point-in-time recovery, and the time of the latest one? (This is gate G3: I will not ask you to apply anything until a restore point exists.)

## Part D. Four answers I need in writing
1. **Artwork rights:** you told me the expansion's art comes from the same sources as the 45-card deck. I have recorded that as your statement. I cannot verify it from the repo.
2. **Capture enforcement ON at launch** is recorded as approved. Say whether the website (plantdex.online) is promoted in the same window: once enforcement is on, the website's old two-tap "found it" is refused by the database, so the website build needs the camera flags too, or it must stop offering that button.
3. **Which App Store Connect state is 1.0.0 in** (In Review, Ready for Sale, Pending Developer Release)? 1.1.0 can only be submitted once 1.0.0 is out of review.
4. **A working account for App Review** (an email and password I do not need to see; it goes in App Store Connect notes): confirm you will create one on production after launch.

## What happens after you send these
I turn your output into the exact ordered migration list for production (only what is missing), re-check it against the TEST-proven order, and ask for your "go" for each production step. Nothing moves before that.
