# Lane 2 (restore/v1-b) notes for lane 1 / the coordinator

- `src/components/scan/restore-lane2.css` holds ALL lane 2 CSS (scan, celebrations, card check, mastery moment, Garden), scoped by
  `[data-restore]`, `[data-l2]`, `dialog.pd-learn`, `.pd-cel*`, `.earned-card--final`. It sits under the scan lane's ownership glob because a new
  file under `src/app/` has no owner in `agents/ownership.json`. No globals.css edit was made.
- Shared primitive wished for: `[data-restore] .holo-border/.holo-fill` and `[data-restore] .d2-btn--primary` (gradient key) are re-asserted
  in that file. If lane 1 moves them into the shared restore block, delete the duplicates there.
- `/qa-celebration` and `/qa-moment` harness pages are local, untracked, never shipped.
