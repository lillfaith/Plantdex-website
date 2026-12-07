# Visual PR review (test only)

Base: `preview/release-candidate` @ `7a81df42`. Each preview branch is the PR's own commits, cherry-picked onto that base,
independent of the others. `preview/visual-all` merges all four (clean, no conflicts). Nothing here is merged, deployed or
dispatched; the original PR branches are untouched.

| PR | Preview branch | SHA | Conflicts | tsc / vitest |
|---|---|---|---|---|
| #132 ui/game-ui-pass | `preview/visual-132` | a87cfc4f | none (clean cherry-pick) | clean / 2905 pass |
| #133 agent/quests/seasons-game | `preview/visual-133` | 93eabf92 | none | clean / 2908 pass |
| #134 agent/discoveries/board-scoreboard | `preview/visual-134` | 7a81df42 (= base) | n/a: all of its commits are already ancestors of the base, so there is nothing to apply | clean / 2905 pass |
| #135 coord/account-passport | `preview/visual-135` | 09c2f193 | none | clean / 2905 pass |
| all four | `preview/visual-all` | ce091a5b | none (disjoint files) | clean / 2908 pass |

Screenshots: Playwright Chromium (system Chrome), 390x844 and 320x640, DPR 2, full page unless noted. Seeded demo data only: ten
discoveries and four learned cards in localStorage, welcome flag set. The build used a placeholder Supabase URL
(`demo-preview.invalid`, fake anon key) so the account forms render; the "passport" shots use a fabricated local session for
`demo@example.invalid`. No real account, email or network call. Files: `<pr>/before-*.png`, `after-*.png`, `compare-*.png`
(labelled side by side). `all/` holds the combined branch.
Capture artefacts, not bugs: in full-page shots the fixed bottom nav and the sticky Field Research panel appear mid-page.

Verification notes: `agent-guard diff --base origin/preview/release-candidate` passes for #132 (role ui), #133 (quests), #135
(coordinator: it touches `src/app/account/**` and `AuthForms`, which are coordinator-owned). `preview/visual-all` fails the guard
by design because it mixes lanes; it is a review branch, not a mergeable one. `tsc` needs `@capacitor/*` modules that are not
installed in this sandbox, so empty stubs were placed in the worktrees' `node_modules` only (not committed).

## #132 Home eyebrow and bottom nav (ui)
- Changed: below 640px the Home eyebrow clears the header marks; the bottom nav steps aside while a text field has focus
  (`globals.css`, `page.tsx`, 7 lines).
- Not changed: copy, routes, data, nav items, any progression code.
- Observed: Home at 390 and 320 is almost pixel-identical to the base (the fix is a few pixels of spacing). The focus case is
  shown on `/account` (`account-focus-390`): nav hidden and the Create account button visible beneath the keyboard area.
- Safety: no safety copy touched. Conflicts: none. Risk: low; a CSS rule on `:focus-within` could hide the nav on any page
  with a focused input, which is the intent.
- Owner decision: [ ] approve  [ ] changes  [ ] hold

## #133 Seasons field guide (quests)
- Changed: season tabs with collected/total counts, per-season pixel glyph, rows that show COLLECTED / TO FIND, rows fit at 320px;
  test updated (`SeasonsGuide.tsx`, `seasons/page.tsx`, `seasons-eligibility.test.ts`).
- Not changed: which plants belong to which season (still read from the cards), no XP, no clock, nothing stored; the "typical, not
  exact" caveat and the "guessing is guessing" footer remain.
- Observed: a large change from the base: the page moves from a dark list to a lilac guide with tabs showing one season at a time
  (base showed every season at once). No clipped badges at 320. The page background is now light because the page applies a
  PageAtmosphere theme; the owner should confirm that is wanted next to the dark Garden/Account pages.
- Safety: caveat kept; "To find" is claimed only when the card is not yet collected. Conflicts: none. Risk: medium (visual
  identity change, one test edited by the quests lane, which owns it).
- Owner decision: [ ] approve  [ ] changes  [ ] hold

## #134 Field Board scoreboard (discoveries)
- Changed: nothing relative to the base: its commits are already in `preview/release-candidate` (via launch-b2). The before and
  after screenshots are therefore the same by construction, and show the scoreboard as it already ships in the candidate.
- Not changed (and unchanged in the base): rules, opt-in, provisional notice. Signed out, the page shows the sign-in state only.
- Safety: provisional notice present. Conflicts: none. Recommendation: close the PR as already included, or confirm the base is
  meant to carry it.
- Owner decision: [ ] close as included  [ ] needs separate review  [ ] hold

## #135 Account passport (coordinator-owned files)
- Changed: one tabbed Sign in / Create account panel, 44px show-password control, and a signed-in "player passport" card (avatar,
  name, title, Level and Cards tiles with a real progress bar, email line), with links to Profile and Field Board.
- Not changed: auth logic and calls, the import dialog, delete and export (still on `/profile`), the safety notice on the page.
- Observed: signed-out and signed-in at 390 and 320 render without clipping; long text wraps. The page also moves to the light
  lilac atmosphere (same note as #133). In the passport shot the cards tile reads 0/45 because the fabricated session loads no
  server collection; the live value comes from the account. The "Level" tile hides the level name when it equals the title.
- Safety: Herbal safety notice retained. Conflicts: none. Risk: medium (touches `AuthForms`, a coordinator-owned auth surface;
  needs a real-device sign-in/sign-up check before any promotion, which these screenshots cannot cover).
- Owner decision: [ ] approve  [ ] changes  [ ] hold

## Combined branch
`preview/visual-all` builds and passes tests; combined screenshots are in `all/`. The four PRs touch disjoint files, so no
interaction was found. Not a visual regression but worth a look: #133 and #135 pages are light while the base's other
pages in the same dark/light family differ per route.
