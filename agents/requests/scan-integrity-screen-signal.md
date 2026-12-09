# SCR: ownership for the discovery-integrity screen signal (Scan lane)
Approved by the owner in session, 2026-12-09: "Approve the five ownership entries under the Scan lane, following the repository's ownership procedure."
Paths (exact, plus one fixtures directory glob): src/lib/screen-signal.ts, src/lib/screen-signal-browser.ts, src/lib/screen-signal.test.ts, src/lib/fixtures/screen-signal/**, scripts/build_screen_fixtures.py.
Why Scan: the signal decides whether an in-app camera capture may collect (eligibility of the capture), which is the Scan lane's contract; Discoveries consume it and never edit it.
