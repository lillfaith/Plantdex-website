# Contrast of text over scenery (branch C, mockup measurement)

Method: `tools/contrast.py`. Each text box is screenshotted with its glyphs made transparent, so the sample is exactly the scenery behind the text; the ratio is WCAG 2 contrast of the text colour against every pixel. Large text (24px+ serif) needs 3:1, body text 4.5:1. Minimum is a single worst pixel; p5 is the 5th percentile.

| Screen | Text | n | min | p5 | median |
|---|---|---|---|---|---|
| garden-learned | title | 1 | 1.02 | 14.38 | 14.38 |
| garden-learned | count line | 1 | 1.30 | 11.31 | 11.31 |
| garden-empty | empty-state line | 1 | 1.30 | 11.31 | 11.31 |
| garden-learned-320 | title on night band (320) | 1 | 13.32 | 13.49 | 15.58 |
| garden-learned | card-number stake | 3 | 1.16 | 2.54 | 14.58 |
| reveal | plant name | 1 | 5.14 | 10.26 | 10.26 |
| reveal | scientific name | 1 | 4.44 | 7.06 | 8.06 |
| reveal | eyebrow | 1 | 1.35 | 7.96 | 11.16 |
| reveal-320 | scientific name (320) | 1 | 1.56 | 7.06 | 8.06 |
| explore | habitat names (all five) | 5 | 4.68 | 9.06 | 16.37 |
| explore-320 | habitat names (320) | 5 | 6.66 | 12.96 | 16.97 |
