# iPhone checklist (D2.3.1 TEST build, TEST Supabase project only)

Real-device only. Everything below needs a real phone, real camera and the real TEST backend; the mocked-network browser checks in `fidelity-report.md` do not prove any of it.

1. Unzip, run `bash start-iphone-test.command`, wait up to 150 s for the HTTPS address, open it in Safari.
2. Home (signed out, empty): dark ground, labelled "Example" card and companion, gold "Sign in to collect" visible without scrolling.
3. Sign up with a name@example.com address; confirmation link returns to the app signed in.
4. Scan: allow camera, take a photo, consent dialog, Identify. Result order: your photo + the card, then the headline, then the "A suggestion, not an identification" note directly above the matches.
5. Confirm a match (needs the in-app camera while signed in): the reveal is full-screen and dark, the bottom nav is hidden, "View in garden" and "Scan again" are reachable; reduced-motion on = no movement.
6. Collection: tabs, search, Filter, columns toggle on one row at 320 and 390 widths; undiscovered cards are dark and numbered; learned = lavender ring, mastered = gold ring with tabs; open a card and come back (filters and scroll restored).
7. Garden: the whole scene is visible, plants stand in the beds, tap one, the sheet names it and the gold button matches its stage; "All your plants" list works.
8. Explore: five habitat bands with art, Georgia wording ("statewide records, not what grows near you"), Atlas / Research / Learn tabs.
9. Plant profile: warning-bearing card (Yarrow) shows the warning above the actions; ivory reading half is legible outdoors.
10. Learning: take a card check, wrong then right answer, success screen. Note: learning pays +50 XP (`XP_FOR_LEARNING` in `src/lib/progression.ts`); the D2.3 mock text that said "no XP" was a mock-up error.
11. Nothing important sits behind the Scan key or the bottom bar at the end of any page; rotate and use Larger Text 200%.
12. Delete account from Profile works and signs out (TEST data only).
