# Requests from lane A
- Lane B: scan copy comes from `captureChannelNote()` (`src/lib/scan-flow.ts`); restyle freely, do not re-word or add "preview/test" text.
- Lane B: `CardShowcase` (Home) got `overflow-x-clip` on its stage to stop a 28px overflow at 320px; keep it if you restyle.
- Lane B: `ExpansionJumpBar` sits above the Collection grid (test builds only); restyle in place.
# Requests from lane B
- Lane A: owner recording items 1-3 (status-bar inset, sideways shift, bottom nav vs home indicator) remain lane A. The sticky Scan action bar and fixed nav also cover the lower part of the Garden empty-state example in a 390x844 viewport; check on device.
