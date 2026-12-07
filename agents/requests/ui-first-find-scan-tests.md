# Shared Change Request: two scan-owned tests that pin the OLD reveal / refusal wording (applied on `ui/first-find`; guard flags them)

- From lane: ui     Needs: scan owner / coordinator sign-off. The edits are mechanical and are already on `ui/first-find` so `npm run verify` stays green; `agent-guard --role ui` will list both files.
- Why: (1) `scan-route-no-manual.test.ts`: owner-approved 2026-12-07 companion to `coord-launch-b-ui-lane.md` (refusal notice now reads `REFUSAL_COPY`). (2) `scan-reward.test.ts`: it pinned the 520ms face-down hold; the reveal now follows the 0/180/550/900/1200ms beats in `card-reveal-beats.ts`, and reduced motion/Skip land directly (`useState(direct)`).
- Exact diff:
```diff
diff --git a/src/lib/scan-reward.test.ts b/src/lib/scan-reward.test.ts
index ae6a9363..005b9377 100644
--- a/src/lib/scan-reward.test.ts
+++ b/src/lib/scan-reward.test.ts
@@ -251,7 +251,7 @@ describe('the reveal holds the card face down first', () => {
 
   it('starts face down, which is what there is to hold', () => {
     // `revealed` false is the mystery back; the flip class is only applied once it turns.
-    expect(CELEBRATION_SRC).toContain('useState(false)');
+    expect(CELEBRATION_SRC).toContain('useState(direct)');
     expect(CELEBRATION_SRC).toMatch(/revealed \? 'flip-card-revealed' : ''/);
   });
 
@@ -264,9 +264,9 @@ describe('the reveal holds the card face down first', () => {
      * timer. Without the branch, somebody who asked for LESS motion would get MORE waiting:
      * half a second on a static back, then an instant snap with no turn to explain it.
      */
-    expect(CELEBRATION_SRC).toContain('const FACE_DOWN_HOLD_MS = 520');
+    expect(CELEBRATION_SRC).toContain('REVEAL_BEATS.turn.from');
     expect(CELEBRATION_SRC).toContain("window.matchMedia('(prefers-reduced-motion: reduce)')");
-    expect(CELEBRATION_SRC).toMatch(/prefersReducedMotion\(\) \? 60 : FACE_DOWN_HOLD_MS/);
+    expect(CELEBRATION_SRC).toContain('const direct = prefersReducedMotion()');
   });
 
   it('gives the hold something to watch, without moving the composition', () => {
diff --git a/src/lib/scan-route-no-manual.test.ts b/src/lib/scan-route-no-manual.test.ts
index 6d2a851b..1d64b939 100644
--- a/src/lib/scan-route-no-manual.test.ts
+++ b/src/lib/scan-route-no-manual.test.ts
@@ -78,7 +78,7 @@ describe('CollectionRefusalNotice', () => {
     expect(tsx).toContain('min-h-11 min-w-11');
     expect(tsx).toContain('dismissRefusal');
     expect(tsx).toContain('href="/scan"');
-    expect(flat(tsx)).toContain('scanning the plant with the in-app camera while signed in');
+    expect(tsx).toContain('REFUSAL_COPY');
   });
 
   it('is flat lavender, not a dark panel, and never animates', () => {
```
