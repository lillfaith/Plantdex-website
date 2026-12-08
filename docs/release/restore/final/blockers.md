# Blockers and open items (restore/final)

Nothing blocks the TEST install. Honest limits:

1. **Nothing here ran in WKWebView or on a device.** Every visual check is Chromium with a mocked network and simulated insets (47 top / 34 bottom). Status-bar scrim, Home-indicator clearance, haptics, native camera, and sprite animation smoothness are REAL-DEVICE items.
2. **Confirm-and-celebrate was not driven through a real sign-in.** A confirmed find needs a signed-in session and an in-app camera photo. The celebration stages are checked through the real `DiscoveryCelebration` in the real dialog on a temporary harness (never shipped); the scan result stage is checked with a mocked identifier. REAL-TEST-BACKEND needs the owner's phone.
3. **200% text reflow warnings** from `v11-layout.mjs` remain on pages lane 1 owns or that predate this work (Collection tab row `rc-tab`, Learn, Leaderboard heading, Profile, Quests, Shop, Start and legal pages). None are failures (exit 0); Scan now wraps, Garden, Journal and Seed Shelf are clean.
4. **Home (new player) at 320x568** shows the crest and companions first; the gradient "Sign in to collect" key is just below the fold. Lane 1's screen, left as approved at gate 1.
5. **Welcome intro** is the shell intro; only its key colour was aligned with the other primary actions.
6. Supabase TEST redirect allow-list (`capacitor://localhost/**`) and the 0021 migration remain owner actions on the TEST project; nothing was applied or deployed from here.
7. Two temporary QA pages (`/qa-celebration`, `/qa-moment`) exist only locally and were deliberately kept out of the shipped export. They were once committed to restore/v1-b by mistake; the squash into restore/final drops them from history on this branch.
