# Verification (Playwright, Chrome, mobile + touch emulation, DPR3)
Measured from the rendered HTML mockups, not a working build. Gap = px between bar bottom and nav top (0 = flush). Safe-area: 34px bottom inset emulated at 390 (nav bottom gap is 0 because the inset is padding inside the nav); 0 at 320.

| screen | vp | nav h | nav bottom gap | tabs min WxH | selected | action bar top-bottom | bar to nav/kbd gap | text under bar | targets <44 | text overflow | h-scroll |
|---|---|---|---|---|---|---|---|---|---|---|---|
| explore-full-320 | 320x568 | 64 | 0 | 64x61 | Explore | - | - | none | none | none | no |
| explore-full | 390x844 | 98 | 0 | 78x61 | Explore | - | - | none | none | none | no |
| explore-twocol-320 | 320x568 | 64 | 0 | 64x61 | Explore | - | - | none | none | none | no |
| explore-twocol | 390x844 | 98 | 0 | 78x61 | Explore | - | - | none | none | none | no |
| garden-empty-320 | 320x568 | 64 | 0 | 64x61 | Garden | 425-504 | 0 | none | none | none | no |
| garden-empty | 390x844 | 98 | 0 | 78x61 | Garden | 641-746 | 0 | none | none | none | no |
| garden-learned-320 | 320x568 | 64 | 0 | 64x61 | Garden | 398-504 | 0 | none | none | none | no |
| garden-learned | 390x844 | 98 | 0 | 78x61 | Garden | 597-746 | 0 | none | none | none | no |
| garden-sprout-320 | 320x568 | 64 | 0 | 64x61 | Garden | 398-504 | 0 | none | none | none | no |
| garden-sprout | 390x844 | 98 | 0 | 78x61 | Garden | 615-746 | 0 | none | none | none | no |
| home-collector-320 | 320x568 | 64 | 0 | 64x61 | Home | 425-504 | 0 | none | none | none | no |
| home-collector | 390x844 | 98 | 0 | 78x61 | Home | 667-746 | 0 | none | none | none | no |
| home-first-find-320 | 320x568 | 64 | 0 | 64x61 | Home | 425-504 | 0 | none | none | none | no |
| home-first-find | 390x844 | 98 | 0 | 78x61 | Home | 667-746 | 0 | none | none | none | no |
| home-learning-320 | 320x568 | 64 | 0 | 64x61 | Home | 425-504 | 0 | none | none | none | no |
| home-learning | 390x844 | 98 | 0 | 78x61 | Home | 667-746 | 0 | none | none | none | no |
| home-mastery-320 | 320x568 | 64 | 0 | 64x61 | Home | 425-504 | 0 | none | none | none | no |
| home-mastery | 390x844 | 98 | 0 | 78x61 | Home | 667-746 | 0 | none | none | none | no |
| home-new-320 | 320x568 | 64 | 0 | 64x61 | Home | 382-504 | 0 | none | none | none | no |
| home-new | 390x844 | 98 | 0 | 78x61 | Home | 597-746 | 0 | none | none | none | no |
| home-research-320 | 320x568 | 64 | 0 | 64x61 | Home | 425-504 | 0 | none | none | none | no |
| home-research | 390x844 | 98 | 0 | 78x61 | Home | 667-746 | 0 | none | none | none | no |
| keyboard-open-320 | 320x568 | - | - | - | - | 273-352 | 0 | none | none | none | no |
| keyboard-open | 390x844 | - | - | - | - | 465-544 | 0 | none | none | none | no |
| reveal-320 | 320x568 | 64 | 0 | 64x61 | - | 425-504 | 0 | none | none | none | no |
| reveal | 390x844 | 98 | 0 | 78x61 | - | 615-746 | 0 | none | none | none | no |
