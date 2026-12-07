# Shared Change Request: first-frame bridge in `src/app/layout.tsx` (coordinator-owned; NOT applied here)

- From lane: ui (`ui/first-find`)     Needs: coordinator (`layout.tsx` exact path)
- Why: onboarding is decided after hydration, so Home paints ~200ms before the welcome dialog. `welcomeHeadScript()` (`src/lib/first-run.ts`, tested in `first-run-landing.test.ts`) sets `data-welcome="pending"` on `<html>` before first paint on Home only, for a device with no welcome flag and no saved collection; CSS (`.welcome-cover`) paints violet dusk until `WelcomeIntro` resolves it. It only reads localStorage, writes nothing, and never decides to SHOW the welcome. Without this change everything still works (the cover simply never shows).
- Exact diff:
```diff
+import { welcomeHeadScript } from '@/lib/first-run';
@@ export default function RootLayout
-    <html lang="en" className={`${outfit.variable} ${fraunces.variable}`}>
+    <html lang="en" className={`${outfit.variable} ${fraunces.variable}`} suppressHydrationWarning>
+      <head>
+        <script dangerouslySetInnerHTML={{ __html: welcomeHeadScript(process.env.NEXT_PUBLIC_BASE_PATH ?? '') }} />
+      </head>
       <body>
```
- Risk/rollback: first paint only; revert the three lines. `suppressHydrationWarning` is needed because the script adds an attribute to `<html>` before React hydrates.
- Also needed from coordinator: `agents/ownership.json` already covers `src/lib/first-run*` and `src/lib/card-reveal*`; no change required.
- Scan lane (not done here, their files): a `<FirstUseHint id="scan" />` above the camera in the scan page; `HINT_COPY.scan` exists.
