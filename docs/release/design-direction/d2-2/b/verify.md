# Verification (MOCKUP measurements in desktop Chrome via Playwright; NOT device or Safari evidence)

`ceiling` = top of the sticky action bar, else nav top minus the raised Scan key (14px). `firstRow` = bottom of the first grid row incl. captions. `lastClear` = after scrolling to the end, the lowest rendered element sits above the ceiling. Small text excludes the mock label, fixture marks, the sealed-card art and the nav labels (12px, owned by d22-system; flagged in README).

| screen | size | overflow | first row bottom / ceiling | last item clear at end | text < 12.5px | taps < 44px |
|---|---|---|---|---|---|---|
| 10a-collection-2col | 390x844 | 0 | 481 / 732 OK | yes | 0 | 0 |
| 10a-collection-2col | 320x568 | 0 | 425 / 456 OK | yes | 0 | 0 |
| 10b-collection-3col | 390x844 | 0 | 382 / 732 OK | yes | 0 | 0 |
| 10b-collection-3col | 320x568 | 0 | 345 / 456 OK | yes | 0 | 0 |
| 10c-collection-filter-sheet | 390x844 | 0 | 481 / 844 OK | yes | 0 | 0 |
| 10c-collection-filter-sheet | 320x568 | 0 | 425 / 568 OK | yes | 0 | 0 |
| 10d-collection-grouped | 390x844 | 0 | 423 / 732 OK | yes | 0 | 0 |
| 10d-collection-grouped | 320x568 | 0 | 386 / 456 OK | yes | 0 | 0 |
| 20a-field-pass | 390x844 | 0 | - | yes | 0 | 0 |
| 20a-field-pass | 320x568 | 0 | - | yes | 0 | 0 |
| 20b-field-pass-scrolled | 320x568 | 0 | - | yes | 0 | 0 |
| 30a-detail-learned | 390x844 | 0 | - | yes | 0 | 0 |
| 30a-detail-learned | 320x568 | 0 | - | yes | 0 | 0 |
| 30b-detail-learned-scrolled | 390x844 | 0 | - | yes | 0 | 0 |
| 30b-detail-learned-scrolled | 320x568 | 0 | - | yes | 0 | 0 |
| 30c-detail-long-name-mastered | 390x844 | 0 | - | yes | 0 | 0 |
| 30c-detail-long-name-mastered | 320x568 | 0 | - | yes | 0 | 0 |
| 30d-detail-long-name-scrolled | 320x568 | 0 | - | yes | 0 | 0 |
| 40a-scan-photo-review | 390x844 | 0 | - | yes | 0 | 0 |
| 40a-scan-photo-review | 320x568 | 0 | - | yes | 0 | 0 |
| 40b-scan-likely | 390x844 | 0 | - | yes | 0 | 0 |
| 40b-scan-likely | 320x568 | 0 | - | yes | 0 | 0 |
| 40c-scan-ambiguous | 390x844 | 0 | - | yes | 0 | 0 |
| 40c-scan-ambiguous | 320x568 | 0 | - | yes | 0 | 0 |
| 40d-scan-already-discovered | 390x844 | 0 | - | yes | 0 | 0 |
| 40d-scan-already-discovered | 320x568 | 0 | - | yes | 0 | 0 |
| 40e-scan-mastery-attempt | 390x844 | 0 | - | yes | 0 | 0 |
| 40e-scan-mastery-attempt | 320x568 | 0 | - | yes | 0 | 0 |
| 40f-auth-pending-context | 390x844 | 0 | - | yes | 0 | 0 |
| 40f-auth-pending-context | 320x568 | 0 | - | yes | 0 | 0 |
| 41a-scan-weak | 390x844 | 0 | - | yes | 0 | 0 |
| 41b-scan-rejected | 390x844 | 0 | - | yes | 0 | 0 |
| 41c-scan-library | 390x844 | 0 | - | yes | 0 | 0 |
| 41d-scan-expired | 390x844 | 0 | - | yes | 0 | 0 |
| 41e-scan-failed | 390x844 | 0 | - | yes | 0 | 0 |
| 41f-scan-offline | 390x844 | 0 | - | yes | 0 | 0 |
| 41g-scan-refusal | 390x844 | 0 | - | yes | 0 | 0 |
| 50a-journal | 390x844 | 0 | - | yes | 0 | 0 |
| 50a-journal | 320x568 | 0 | - | yes | 0 | 0 |
| 50b-journal-edit-keyboard | 390x844 | 0 | - | yes | 0 | 0 |
| 50b-journal-edit-keyboard | 320x568 | 0 | - | yes | 0 | 0 |
| 51a-seed-shelf | 390x844 | 0 | - | yes | 0 | 0 |
| 51a-seed-shelf | 320x568 | 0 | - | yes | 0 | 0 |
| 52a-field-board-ties | 390x844 | 0 | - | yes | 0 | 0 |
| 52a-field-board-ties | 320x568 | 0 | - | yes | 0 | 0 |
| 52b-field-board-partial | 390x844 | 0 | - | yes | 0 | 0 |
| 52b-field-board-partial | 320x568 | 0 | - | yes | 0 | 0 |
