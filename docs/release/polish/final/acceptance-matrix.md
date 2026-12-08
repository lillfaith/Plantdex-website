# Acceptance matrix, polish/final

Levels: AUTOMATED, MOCKED-BROWSER (Chromium, mocked network, simulated insets), REAL-TEST-BACKEND, REAL-DEVICE.

| Step / journey | AUTOMATED | MOCKED-BROWSER | REAL-TEST-BACKEND | REAL-DEVICE |
|---|---|---|---|---|
| 1 Home (new) | done | done (shots, recording) | - | owner |
| 2 Scan: camera first | done | done | - | owner (native camera) |
| 3 Review: Continue dominates | done | done | - | owner |
| 4 Consent: providers, count | done | done | - | owner |
| 5 Identify / processing | done | done | owner (live identifier) | owner |
| 6 Result: uncertainty, card art labelled | done | done (signed-out notice) | owner | owner |
| 7 Check before you log (silhouette) | done (render, gating source guard, reduced motion) | done on harness only | owner (signed in, camera) | owner |
| 8 Celebration (first: card, companion, rewards, continue; later: quick) | done (committed-state integration test, reveal beats) | done 390/320/200% | owner | owner (haptics) |
| 9 Card check + growth | done | done | owner | owner |
| 10 Garden selection by stage | done | done | - | owner |
| 11 Returning Home objective, key above nav (found, learned, mastered, six) | done | done 390/320 | - | owner |
| 12 Mastery final form + next adventure | done | done on harness | owner (real sighting + mastery) | owner |
| New player / existing player | done | done | owner | owner |
| Repeat discovery, no re-award | done (idempotent reducers) | - | owner | - |
| Multiple rewards (level, frame, Field Card) | done | done (heavy preset) | owner | - |
| Expansion draft (TEST) | done | done (collections bar, draft profile) | owner | - |
| Failures: camera denied, offline, provider failure | done | camera-recovery, auth-return | owner | owner |
