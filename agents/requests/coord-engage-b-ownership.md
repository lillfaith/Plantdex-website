# SCR: ownership for local notifications (engage/b)
Requested by the owner in session, 2026-12-09 (notifications that bring players back, true claims only). NOT YET APPROVED: the coordinator must add the entry to agents/ownership.json; `src/lib/ownership.test.ts` fails until then (same state as engage/a's SCR).
Proposed rule (owner: coordinator, tier 1), new files only:
src/lib/notifications/**, src/components/notifications/**.
`src/lib/native-wrapper/native-notifications.ts` is already covered by the existing native-wrapper rule.
Also edited (existing, owned elsewhere): src/components/profile/ProfileView.tsx (one settings line), src/components/scan/ScanPanel.tsx (one line: the post-discovery permission ask), src/app/layout.tsx (mounts the bridge), src/app/privacy/page.tsx (local-storage disclosure), package.json / package-lock.json / ios/App/CapApp-SPM/Package.swift (two plugins, via `npx cap sync ios`).
