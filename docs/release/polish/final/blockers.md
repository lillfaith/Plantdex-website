# Blockers and owner actions

1. **Real device:** nothing ran in WKWebView. Status-bar scrim, Home-indicator clearance, native camera, haptics and animation smoothness are untested.
2. **Signed-in confirm path:** the silhouette, the celebration stages and the mastery moment were shown on temporary harness pages (the real components); a signed-in camera confirm needs the owner's phone.
3. **Backend (TEST project):** migrations 0020 (eligible cards) and 0021 (sighting date not future) are written, not applied; `herbdex-action` must be redeployed (it counts only countable sighting dates; a sighting dated tomorrow UTC counts today by design); seed data and the redirect allow-list `capacitor://localhost/**` are owner actions. Nothing was applied from here.
4. **Safety reviews:** botanical and safety review of the 85 expansion drafts is outstanding (they stay TEST-gated); medicinal wording review per `docs/release/medicinal-claims-review.md`.
5. **App Store:** draft icon, paid Developer account, bundle-id registration, privacy labels and submission pack are open.
6. **v11-layout** reports FAIL only for the temporary `/qa-celebration` harness route; real routes pass (200% text keeps warnings on pages lane B listed).
