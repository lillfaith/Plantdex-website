# App Store Connect: upload steps for the media kit

Specs below were checked 2026-12-09 from memory of Apple's current Screenshot specifications and App preview specifications. Specs change: RE-CHECK
developer.apple.com > App Store Connect Help > "Screenshot specifications" and "App preview specifications" at upload time.

## Screenshots
* Required: the 6.9" set. Provided at 1320x2868 (portrait), PNG, RGB, no alpha: `screenshots/6.9-inch-1320x2868/`.
* Apple scales 6.9" down for other iPhone sizes when only the largest set is supplied. Extra sizes are included in case App Store Connect asks:
  `6.7-inch-1290x2796` (6.7" display) and `6.5-inch-1284x2778` (6.5" display; 1242x2688 is also accepted by Apple). These are resampled from the 6.9" posters, not re-captured.
* 1 to 10 screenshots per size; 6 provided. Do not add device frames or content that is not the app.

## Steps
1. App Store Connect > My Apps > PlantDex > the version > Localizations: English (U.S.) is the primary language; upload to en-US only for V1.
2. Under "iPhone 6.9" Display" choose Upload and select the six files at once, in file-name order.
3. ORDER MATTERS: the first three show in search results. Keep 01-home, 02-discover, 03-collection first; then 04-garden, 05-learn, 06-daily. Drag to reorder if needed.
4. Open the 6.5" and 6.7" sections only if the console requires them; use the matching folders.
5. App Preview (optional): upload the finished video to the 6.9" section (see APP-PREVIEW-SHOTLIST.md). Select the poster frame. Nothing is provided yet because no native footage exists.
6. Subtitle (30 characters max): A) "Collect real-world plant cards" (30) or B) "Scan, collect and grow plants" (29). Owner picks.
7. Save, then review in "Preview" before adding the build to the submission.

## Content checks before upload
* Screenshots come from the RC3 code (98fcb67a) with a seeded demo collection and a mocked Card of the Day; the coin figure shown (+50) is the real server reward (`cotd_reward()`), but the screen was captured in a mocked-network browser, not a device. Replace with true device captures if you prefer.
* "125" = 45 deck cards + 80 collectible expansion cards (Field Cards excluded); the app itself prints "18 of 125 across all collectible cards". Re-verify if the expansion set changes.
* "Medicinal plants" is a topic only; the app says traditional use, not proven treatment.
* The screenshots show a "Sign in" button and the Home level card; hide nothing that is real.
* Final art/licence approval of the expansion cards is an owner decision (see docs/release/expansion/OWNER-APPROVAL.md): posters 03 and 06 show deck cards only, but 125 counts the expansion.
