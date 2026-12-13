# While you were away: NWS station weather (private TEST)

Flag: `NEXT_PUBLIC_WHILE_AWAY=station` (weather-only note) or `station-preview` (adds the pilot plant rules driven by FIXTURE plant stages, every such row labelled a preview). Draft rules never run in `station`.

- **Source:** National Weather Service `api.weather.gov`, which covers every US state. The app sends only the STATE the player chose (never coordinates or an account). The function looks up the NWS observation stations nearest the state capital and serves the nearest one that is reporting recently (up to three tried). Checked live: all 49 selectable states resolved to a station with a reading under 3 h old.
- **Server:** edge function `weather-observations` refreshes a state at most once an hour and caches the normalised sky readings in `weather_obs_cache` (migration 0025, one row per state, service role only). The app never calls the NWS.
- **Event:** overcast onset, debounced (needs a prior non-overcast reading, a quiet hour before, and two or more mostly-overcast readings in the hour after). Readings with no sky data are dropped, never read as clear. A feed whose newest reading is more than 3 h old produces no note.
- **Deploy to TEST (not done):** apply 0025 to the TEST project; deploy `weather-observations` (public read, `verify_jwt` on, called with the anon key); optionally set secret `NWS_USER_AGENT`. Then build with the flag.
- **Not covered:** push notifications, production, real field-stage evidence.
