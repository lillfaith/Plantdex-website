# Sticky-bar / overlap measurements (INTEGRATED-MOCKED-NETWORK)

Real Chromium, real built app (TEST ref, flags on), mocked network. Script: `scripts/qa/measure-overlap.mjs`. Rects are CSS px from `getBoundingClientRect()` taken after the stage settles, WITHOUT scrolling by the script (the app's own scroll-into-view effect applies). `nav` = top edge of the fixed bottom nav. `inView` = fully above the nav and inside the viewport. Keyboard is emulated by shrinking the viewport height (508 for 390x844, 308 for 320x568); a real on-screen keyboard was NOT tested.

Summary
- No control sits under the nav at 390x844 or 320x568 (underNav=false everywhere). All controls measured are >=44px tall (smallest 44, primary 48-56); narrowest 69px.
- Reveal destinations ("See Dandelion grow" 52px, "Scan another" 44px) are a sticky bar inside the reveal dialog: visible without scrolling at 390x844, 320x568 and at the 508 keyboard height. At 308 high, "See Dandelion grow" is visible and "Scan another" ends at 263 vs nav 250 (the dialog is a top-layer element over the nav, so the control is reachable: reach=true; the nav overlap is only geometric).
- Results actions (None match / Try another angle / Retry) are NOT sticky (position static). At 390x844 the scroll effect lands them at 736-780 (nav 786). At 320x568 they land at 857-953, below the fold, so they need a scroll. Same at keyboard heights. Not changed (behaviour change out of scope); noted for the owner.
- Traits dialog buttons are inside a scrolling dialog and start below the fold at every size (need dialog scroll).
- Consent buttons and the "Continue with 1 photo" button are visible at 390x844 and 320x568; with the keyboard-height viewport they are partly/fully scrolled above the fold (page scroll position retained), reachable by scrolling.

| Viewport | Stage | Control | h x w | top-bottom | nav top | in view | under nav |
|---|---|---|---|---|---|---|---|
| 390x844 | Scan, 1 photo held | Continue with 1 photo (Identify) | 56 x 356 | 481-537 | 786 | yes | no |
| 390x844 | Consent | Send photo(s) | 44 x 320 | 453-497 | 786 | yes | no |
| 390x844 | Consent | Not now | 44 x 320 | 505-549 | 786 | yes | no |
| 390x844 | Consent | Back to photos | 44 x 320 | 557-601 | 786 | yes | no |
| 390x844 | Results | Check traits | 44 x 283 | 612-656 | 786 | yes | no |
| 390x844 | Results | None match | 44 x 112 | 736-780 | 786 | yes | no |
| 390x844 | Results | Try another angle | 44 x 148 | 736-780 | 786 | yes | no |
| 390x844 | Results | Retry | 44 x 69 | 736-780 | 786 | yes | no |
| 390x844 | Traits dialog | This matches my plant | 48 x 310 | 976-1024 | 786 | no | no |
| 390x844 | Traits dialog | I'm not sure yet | 44 x 310 | 1032-1076 | 786 | no | no |
| 390x844 | Reveal actions | See Dandelion grow | 52 x 300 | 670-722 | 786 | yes | no |
| 390x844 | Reveal actions | Scan another | 44 x 300 | 728-772 | 786 | yes | no |
| 390x844 | Refusal | Take a new photo | 44 x 153 | 394-438 | 786 | yes | no |
| 320x568 | Scan, 1 photo held | Continue with 1 photo (Identify) | 56 x 286 | 84-140 | 510 | yes | no |
| 320x568 | Consent | Send photo(s) | 44 x 250 | 56-100 | 510 | yes | no |
| 320x568 | Consent | Not now | 44 x 250 | 108-152 | 510 | yes | no |
| 320x568 | Consent | Back to photos | 44 x 250 | 160-204 | 510 | yes | no |
| 320x568 | Results | Check traits | 44 x 213 | 717-761 | 510 | no | no |
| 320x568 | Results | None match | 44 x 112 | 857-901 | 510 | no | no |
| 320x568 | Results | Try another angle | 44 x 148 | 857-901 | 510 | no | no |
| 320x568 | Results | Retry | 44 x 69 | 909-953 | 510 | no | no |
| 320x568 | Traits dialog | This matches my plant | 48 x 240 | 1020-1068 | 510 | no | no |
| 320x568 | Traits dialog | I'm not sure yet | 44 x 240 | 1076-1120 | 510 | no | no |
| 320x568 | Reveal actions | See Dandelion grow | 52 x 230 | 408-460 | 510 | yes | no |
| 320x568 | Reveal actions | Scan another | 44 x 230 | 466-510 | 510 | yes | no |
| 320x568 | Refusal | Take a new photo | 44 x 153 | 276-320 | 510 | yes | no |
| 390x844 keyboard (vh 508) | Scan, 1 photo held | Continue with 1 photo (Identify) | 56 x 356 | 10-66 | 450 | yes | no |
| 390x844 keyboard (vh 508) | Consent | Send photo(s) | 44 x 320 | -12-32 | 450 | no | no |
| 390x844 keyboard (vh 508) | Consent | Not now | 44 x 320 | 40-84 | 450 | yes | no |
| 390x844 keyboard (vh 508) | Consent | Back to photos | 44 x 320 | 92-136 | 450 | yes | no |
| 390x844 keyboard (vh 508) | Results | Check traits | 44 x 283 | 612-656 | 450 | no | no |
| 390x844 keyboard (vh 508) | Results | None match | 44 x 112 | 736-780 | 450 | no | no |
| 390x844 keyboard (vh 508) | Results | Try another angle | 44 x 148 | 736-780 | 450 | no | no |
| 390x844 keyboard (vh 508) | Results | Retry | 44 x 69 | 736-780 | 450 | no | no |
| 390x844 keyboard (vh 508) | Traits dialog | This matches my plant | 48 x 310 | 934-982 | 450 | no | no |
| 390x844 keyboard (vh 508) | Traits dialog | I'm not sure yet | 44 x 310 | 990-1034 | 450 | no | no |
| 390x844 keyboard (vh 508) | Reveal actions | See Dandelion grow | 52 x 300 | 351-403 | 450 | yes | no |
| 390x844 keyboard (vh 508) | Reveal actions | Scan another | 44 x 300 | 409-453 | 450 | no | yes (geometric) |
| 390x844 keyboard (vh 508) | Refusal | Take a new photo | 44 x 153 | 226-270 | 450 | yes | no |
| 320x568 keyboard (vh 308) | Scan, 1 photo held | Continue with 1 photo (Identify) | 56 x 286 | -86--30 | 250 | no | no |
| 320x568 keyboard (vh 308) | Consent | Send photo(s) | 44 x 250 | -264--220 | 250 | no | no |
| 320x568 keyboard (vh 308) | Consent | Not now | 44 x 250 | -212--168 | 250 | no | no |
| 320x568 keyboard (vh 308) | Consent | Back to photos | 44 x 250 | -160--116 | 250 | no | no |
| 320x568 keyboard (vh 308) | Results | Check traits | 44 x 213 | 717-761 | 250 | no | no |
| 320x568 keyboard (vh 308) | Results | None match | 44 x 112 | 857-901 | 250 | no | no |
| 320x568 keyboard (vh 308) | Results | Try another angle | 44 x 148 | 857-901 | 250 | no | no |
| 320x568 keyboard (vh 308) | Results | Retry | 44 x 69 | 909-953 | 250 | no | no |
| 320x568 keyboard (vh 308) | Traits dialog | This matches my plant | 48 x 240 | 989-1037 | 250 | no | no |
| 320x568 keyboard (vh 308) | Traits dialog | I'm not sure yet | 44 x 240 | 1045-1089 | 250 | no | no |
| 320x568 keyboard (vh 308) | Reveal actions | See Dandelion grow | 52 x 230 | 161-213 | 250 | yes | no |
| 320x568 keyboard (vh 308) | Reveal actions | Scan another | 44 x 230 | 219-263 | 250 | no | yes (geometric) |
| 320x568 keyboard (vh 308) | Refusal | Take a new photo | 44 x 153 | 146-190 | 250 | yes | no |
