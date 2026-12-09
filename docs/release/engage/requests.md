# Engage lane requests (B to A and coordinator)

## To engage/a: Card of the Day
Notifications consume ONE seam, `src/lib/notifications/card-of-the-day-source.ts`, typed `(dayKey: 'YYYY-MM-DD') => { herbId: string } | null`.
It currently returns no pick, so no Card of the Day notification is planned (the scheduler never invents a card).
To wire it: export the server-picked card for a given local date from your client function and make `cardOfTheDaySource` call it.
The pick must be deterministic per date (the scheduler asks for the next 7 days at once). If a pick for a future day is not known on the client, return null for that day.
The notification deep-links to `/herbdex/<herbId>`; say if Card of the Day should open a different screen.

## To coordinator
- Ownership SCR: agents/requests/coord-engage-b-ownership.md.
- Reminder settings are local-only (per account scope). The only synced preference table, `profiles`, is pinned to seven columns by profile-schema.test.ts, so a synced copy would need a migration and test change in your lane.
