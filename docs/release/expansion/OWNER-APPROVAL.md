# Owner approval record - expansion content (cards #57-141)

Recorded 2026-12-08 on branch `expansion/a` (base `a4e335c1`).

## Owner statement (verbatim from the owner's instruction)

> the owner states they completed the botanical and medicinal safety approval of the expansion content.

## What it is recorded against

The exact reviewed content revision: staging branch `content/expansion-85` at commit `b9f12870021ce6246c461716ed1ef2e97e809731` (profiles, research, records), as imported into the app on this base. The `docs/expansion/content-prep/` records and profiles in this tree are byte-identical to that revision (`git diff origin/content/expansion-85 a4e335c1 -- docs/expansion/content-prep` shows only the un-imported `research/` and `research-handoff/` directories as absent here).

## What it does and does not do

- Applies to the content at that revision only. Any later change to a record, profile or caution needs its own approval.
- All evidence classifications, cautions and safety disclosures stay exactly as staged. Approval does NOT upgrade any evidence class, verify any source, or supply content the staged revision lacks.
- It does not cover artwork approval or licence records (the readiness matrix lists 54 review-ready cards with art approval not recorded) and it does not resolve the five taxonomy rulings by itself. Those are handled card by card in `activation-report.md`.
- It authorises activation in the isolated TEST build and TEST Supabase project (`vgjehmwcpavflbfhbbrp`) only.
- **Public / production activation still needs a separate owner approval.** Nothing here touches production (`vygiamigomwlvnwkryyl`).


## Production activation (recorded 2026-12-15)

Owner statement, in chat on 2026-12-15: "ship the 80 card expansion". This is the separate public / production approval the section above says is still needed. It applies to the SAME content revision (`content/expansion-85@b9f12870021ce6246c461716ed1ef2e97e809731`, the 80 cards in `src/data/expansion-approved.json`; the five held cards stay held).

Still open, and not resolved by that statement: **artwork approval and licence records** for the cards the readiness matrix lists as "art approval not recorded". The owner should confirm in writing that the artwork rights are held before the production seed SQL is run; the build ships whatever art `scripts/expansion/stage-art.mjs` stages.

Owner follow-up, 2026-12-15: "same sources for the 45 card deck as the 80 card expansion". Recorded as the owner's statement that the expansion's artwork comes from the same sources, and so carries the same rights position, as the 45-card deck. Not verified by an agent: the repository holds no licence records for either set.
