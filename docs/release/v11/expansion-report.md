# V1.1 Lane A: expansion visibility

Evidence: AUTOMATED + MOCKED-BROWSER.

- The owner's ZIP (`PlantDex-ios-xcode-v1rc-cdfecf7b`) WAS built with `NEXT_PUBLIC_EXPANSION=test`: it contains 146 `herbdex/*` pages and the expansion art. The 85 cards were simply undiscoverable, rendered in `ExpansionSection` below the whole 45-card grid (and Field Cards), under a header that only says "0 of 45".
- Fix: `ExpansionJumpBar` at the top of Collection (test builds only; nothing when the gate is closed): "Plantdex Collection 01 · 0/45", "Expansion (draft) · 0/85", "0 of 130 across all collectible cards", linking to the section. Per-collection totals and overall total are separate; the 45 cards and 9 Field Cards are untouched. Verified in a built export at 390px: 85 chips render.
- Taxonomy holds remain unmatchable; public list stays empty; flag unset gives no expansion code.

## Server state (NOT applied, by rule)
Browsing needs none of it. Collecting an expansion card with an account needs, TEST project only (`vgjehmwcpavflbfhbbrp`): (1) migration `0020_eligible_cards.sql`; (2) `supabase/seeds/test-expansion-85.sql`; (3) `supabase secrets set PLANTDEX_EXPANSION=test` then `supabase functions deploy herbdex-action identify-plant seed-packet`. Exact commands and rollback: `docs/release/v1/ios-install.md` ("TEST database migrations"). Until then a signed-in collect of an expansion card is refused by the server.
