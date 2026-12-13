# While you were away: NWS station weather (private TEST)

Flag: `NEXT_PUBLIC_WHILE_AWAY=station` (weather-only note) or `station-preview` (adds the pilot plant rules driven by FIXTURE plant stages, every such row labelled a preview). Draft rules never run in `station`.

- **Source:** National Weather Service `api.weather.gov`, station **KGVL** (Gainesville, Gilmer Memorial Airport, North Georgia). One station, an allow-list of one.
- **Server:** edge function `weather-observations` fetches the last 72 h at most once an hour and caches the normalised sky readings in `weather_obs_cache` (migration 0025, service role only). The app never calls the NWS and sends nothing about the player.
- **Event:** overcast onset, debounced (needs a prior non-overcast reading, a quiet hour before, and two or more mostly-overcast readings in the hour after). Readings with no sky data are dropped, never read as clear. A feed whose newest reading is more than 3 h old produces no note.
- **Deploy to TEST (not done):** apply 0025 to the TEST project; deploy `weather-observations` (public read, `verify_jwt` on, called with the anon key); optionally set secret `NWS_USER_AGENT`. Then build with the flag.
- **Not covered:** push notifications, production, any station but KGVL, real field-stage evidence.
