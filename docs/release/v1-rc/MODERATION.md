# Field Board moderation procedure (owner)

Why this exists: the Field Board shows opt-in display names to other players, which is user-generated content (App Store guideline 1.2).
What ships: a display-name filter (client and database), **Report name** on every other player's row, a **Block** that is local to the
device, and a support address (`NEXT_PUBLIC_SUPPORT_EMAIL`). Nothing here is automated: **you review reports by hand**.

## What a player sees
- Names are refused when saved if they are not 1-24 letters/numbers/space/`. _ - '`, look like a web address, email or phone number, or hit a
  small curated blocklist (`src/lib/leaderboard-name-blocklist.ts`, mirrored in migration 0024). The database refuses the same names.
- **Report name** (Report or block, under a row): one reason from a fixed list; one report per player per day; 20 a day. No free text.
- **Block player**: hides that player's row **on this device for this account only**. It is not sent anywhere, does not report them, and the
  other player is not told. It does not follow the player to a new device.

## Review reports (Supabase dashboard, SQL editor, project for the environment you are moderating)
Reports are not readable by any client. Run as the project owner:

```sql
select r.created_at, r.reason, r.reported_user_id,
       p.display_name as reported_name, lp.region_id,
       count(*) over (partition by r.reported_user_id) as reports_against
from public.board_name_reports r
left join public.profiles p on p.user_id = r.reported_user_id
left join public.leaderboard_participants lp on lp.user_id = r.reported_user_id
order by r.created_at desc
limit 100;
```

Decide on the NAME, not the player. A name that breaks the rules is hidden; the rest of the account is untouched.

## Hide a name (neutral default)
Sets the name to the neutral default `Plant Friend`. The score, standing and region are untouched.

```sql
update public.profiles set display_name = 'Plant Friend' where user_id = '<reported_user_id>';
```

A player can type a new name afterwards, and the filter applies to it. If somebody keeps choosing abusive names, take them off the board
(their account and collection are untouched, they can rejoin by choice):

```sql
delete from public.leaderboard_participants where user_id = '<reported_user_id>';
```

## Clear reviewed reports
```sql
delete from public.board_name_reports where reported_user_id = '<reported_user_id>';
```
Run as the owner (RLS does not apply to the dashboard role). Players' own reports are also deleted with their account and are in their data download.

## Support inbox
`NEXT_PUBLIC_SUPPORT_EMAIL` (public by design). TEST/RC builds use `bboymont@gmail.com` (set in `.env.example` and the `rc-test` branch of
`scripts/release/build-ios-release.sh`). It is **not** in `deploy.yml` until release approval; for a production iOS build pass `PROD_SUPPORT_EMAIL`.
Answer reports about names within 24 hours; the App Store reviewer will look for a working route.

## Production
Migration `0024` must be applied to production **after 0023** and before the build ships: the delete-account function lists `board_name_reports`,
so account deletion fails without the table. Add it to `PRODUCTION-DEPLOYMENT-PLAN.md` section 1's set.
