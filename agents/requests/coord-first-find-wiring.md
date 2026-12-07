# Shared Change Request: first-find wiring (returnTo, DeckCta, shell mounts)

- From lane: coordinator      Task: `coord/first-find-wiring`
- Needs: contract

## Why
First Find needs a signed-out player to sign in and land back where they were, and the deck CTA to open the honest /shop state.

## Exact proposal
New `src/lib/return-to.ts` (validated relative returnTo, display-only target). Touches coordinator-owned `src/lib/auth-redirect.ts`, `src/state/AuthProvider.tsx`, `src/components/auth/AuthForms.tsx`, `src/app/account/page.tsx`, `src/components/shop/DeckCta.tsx`, and `src/app/layout.tsx` only if a lane files a mount request.

## Who else depends on it
Scan lane (sign-in link) and ui lane (welcome) import `withReturnTo` / `returnToFrom`. No receipt, reducer, server or migration change.

## Risk and rollback
Navigation only; invalid values are dropped. Revert the commits.

## Does this need the owner? (coordinator fills in)
No (no UI design, spend, safety or production effect).

## Decision
approved: requested by owner in session 2026-12-07 (first-find path)

## Addendum: ScanPanel mounts (scan lane request `scan-first-find-scanpanel-mounts.md`)
Applied hunks 1-5 on `coord/first-find-wiring` (gate, review actions, returnTo on the rate-limit link, footer line removed); hunk 6 (single-flight key) left as the follow-up the request marks optional. `scan-first-find.ts`'s local returnTo stub replaced by `return-to.ts`. No receipt, consent, camera, request or XP path touched.

approved: requested by owner in session 2026-12-07 (first-find path)

## Addendum: layout head script (ui request `ui-first-find-layout-head-script.md`)
Applied as requested: `welcomeHeadScript()` in `<head>`, `suppressHydrationWarning` on `<html>`. Reads localStorage only, no secrets, writes nothing.

approved: requested by owner in session 2026-12-07 (first-find path)
