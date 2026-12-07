# Verification (Playwright, Chrome, DPR3, safe-area bottom 34px mocked)

Columns: nav top/height (px), gap between sticky action bar bottom and nav top (target 0 = bar sits flush above nav), Scan key top, flags. "reach the action bar" = a text block visibly runs under the sticky bar (content must scroll clear in the app; flagged for review).

| screen | viewport | selected tab | nav top/h | bar-to-nav gap | key top | flags |
|---|---|---|---|---|---|---|
| 01-collection-2col | 390x844 | Collection | 746/98 | - | 735 | ok |
| 01-collection-2col | 320x568 | Collection | 470/98 | - | 459 | ok |
| 01-collection-3col | 390x844 | Collection | 746/98 | - | 735 | ok |
| 01-collection-3col | 320x568 | Collection | 470/98 | - | 459 | ok |
| 01c-collection-scrolled-45 | 390x844 | Collection | 746/98 | - | 735 | ok |
| 01d-collection-empty | 390x844 | Collection | 746/98 | 0 | 735 | ok |
| 01d-collection-empty | 320x568 | Collection | 470/98 | 0 | 459 | ok |
| 01e-collection-seed-shelf | 390x844 | Collection | 746/98 | - | 735 | ok |
| 01e-collection-seed-shelf | 320x568 | Collection | 470/98 | - | 459 | ok |
| 01f-collection-journal | 390x844 | Collection | 746/98 | - | 735 | ok |
| 01f-collection-journal | 320x568 | Collection | 470/98 | - | 459 | ok |
| 02a-plant-detail-top | 390x844 | Collection | 746/98 | 0 | 735 | ok |
| 02a-plant-detail-top | 320x568 | Collection | 470/98 | 0 | 459 | ok |
| 02b-plant-detail-scrolled | 390x844 | Collection | 746/98 | 0 | 735 | ok |
| 02b-plant-detail-scrolled | 320x568 | Collection | 470/98 | 0 | 459 | ok |
| 02c-plant-detail-back | 390x844 | Collection | 746/98 | - | 735 | ok |
| 02d-plant-detail-locked | 390x844 | Collection | 746/98 | 0 | 735 | ok |
| 02d-plant-detail-locked | 320x568 | Collection | 470/98 | 0 | 459 | 2 text blocks reach the action bar |
| 03a-field-pass | 390x844 | none (Profile/utility) | 746/98 | - | 735 | ok |
| 03a-field-pass | 320x568 | none (Profile/utility) | 470/98 | - | 459 | ok |
| 03b-frames-and-titles | 390x844 | none (Profile/utility) | 746/98 | - | 735 | ok |
| 03b-frames-and-titles | 320x568 | none (Profile/utility) | 470/98 | - | 459 | ok |
| 03c-customize | 390x844 | none (Profile/utility) | 746/98 | - | 735 | ok |
| 03c-customize | 320x568 | none (Profile/utility) | 470/98 | - | 459 | ok |
| 04b-scan-likely | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04b-scan-likely | 320x568 | Scan | 470/98 | 0 | 459 | 1 text blocks reach the action bar |
| 04c-scan-ambiguous | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04d-scan-weak | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04e-scan-rejected | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04f-scan-library | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04g-scan-expired | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04h-scan-failed | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04i-scan-offline | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04j-scan-refusal | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04a-scan-photo-review | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 04a-scan-photo-review | 320x568 | Scan | 470/98 | 0 | 459 | ok |
| 05a-consent | 390x844 | Scan | 746/98 | 0 | 735 | ok |
| 05a-consent | 320x568 | Scan | 470/98 | 0 | 459 | ok |
| 05b-account-gate | 390x844 | none (Profile/utility) | 746/98 | 0 | 735 | ok |
| 05b-account-gate | 320x568 | none (Profile/utility) | 470/98 | 0 | 459 | 1 text blocks reach the action bar |
| 05c-create-account | 390x844 | none (Profile/utility) | 746/98 | 0 | 735 | ok |
| 05c-create-account | 320x568 | none (Profile/utility) | 470/98 | 0 | 459 | ok |
| 05d-sign-in | 390x844 | none (Profile/utility) | 746/98 | 0 | 735 | ok |
| 05e-sign-in-keyboard | 390x844 | none (Profile/utility) | nav hidden (keyboard) | - | - | ok |
| 05e-sign-in-keyboard | 320x568 | none (Profile/utility) | nav hidden (keyboard) | - | - | ok |
| 06a-field-board | 390x844 | Explore | 746/98 | - | 735 | ok |
| 06a-field-board | 320x568 | Explore | 470/98 | - | 459 | ok |
| 06b-field-board-join | 390x844 | Explore | 746/98 | 0 | 735 | ok |
| 06b-field-board-join | 320x568 | Explore | 470/98 | 0 | 459 | 1 text blocks reach the action bar |
