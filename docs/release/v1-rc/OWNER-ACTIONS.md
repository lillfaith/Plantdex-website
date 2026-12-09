# V1: actions only the owner can take

Production (`vygiamigomwlvnwkryyl`) is **UNKNOWN** to this repo: its Supabase token cannot see it (read-only probes returned 403 / "not visible").
Step 0 is therefore yours: paste `docs/release/v1-rc/prod-probe.sql` (SELECT-only) into the production SQL editor and paste the result into
`PRODUCTION-DEPLOYMENT-PLAN.md` section 1b. Nothing below happens until then.

## Supabase (dashboard, production project)
1. **Read-only probe**: SQL Editor → New query → paste `prod-probe.sql` → Run (each block, or all; the editor shows the last result).
2. **Backups**: Database → Backups → confirm Scheduled backups; Point in Time Recovery if your plan has it (Project Settings → Add-ons → PITR).
   Without PITR, take a manual dump: Project Settings → Database → Connection string (URI, session pooler) → on your machine
   `pg_dump "<connection string>" -Fc -f plantdex-prod-$(date +%F).dump`. Keep the file off the repo.
3. **Function secrets**: Edge Functions → Secrets → add the names in plan step 5 (values typed by you; never pasted into chat or git).
4. **Auth URLs**: Authentication → URL Configuration → Site URL `https://plantdex.online`; Redirect URLs add `https://plantdex.online/**` and
   `capacitor://localhost/**`. Save.
5. **Moderation**: Table Editor → `board_name_reports` (procedure in `MODERATION.md`).

## GitHub (at release, not before)
Settings → Secrets and variables → Actions → **Variables** → New repository variable: `NEXT_PUBLIC_DISCORD_INVITE_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`
(`bboymont@gmail.com`). Not in `deploy.yml` until you approve the release. The iOS prod build takes `PROD_SUPPORT_EMAIL` instead.

## Reviewer account
Sign up in the production app with an address you control (e.g. a `+review` alias), confirm the email, record a find so the app is not empty,
and put the credentials in App Store Connect → App Review Information (never in git). Notes text: `REVIEWER-NOTES.md`.

## App Store Connect
1. Apps → + → New App: iOS, name PlantDex, bundle id `online.plantdex.app`, SKU of your choice.
2. App Privacy → Get Started → answer exactly as `APP-STORE-PRIVACY.md`; add the privacy policy URL `https://plantdex.online/privacy`.
3. App Information → Age Rating → questionnaire (user-generated content: display names, with report + block); Content Rights.
4. Export compliance: answer "uses only standard/exempt encryption (HTTPS)"; or set `ITSAppUsesNonExemptEncryption = NO` in Info.plist.
5. Version page → screenshots (6.9" and 6.5" iPhone), description, keywords, support URL / `bboymont@gmail.com`.
6. Archive in Xcode (`RELEASE-CHECKLIST.md`) → Organizer → Distribute → App Store Connect → TestFlight → internal testers → device checklist.
7. Version page → select the build → Add for Review → Submit.
