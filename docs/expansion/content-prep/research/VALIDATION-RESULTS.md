# validate_research.py results (run on imported files, 2026-12-08)
batch-01: 5 records, 0 errors
batch-02: 5 records, 0 errors
batch-03: 5 records, 0 errors
batch-04: 5 records, 0 errors
batch-05: 5 records, 0 errors
batch-06: 5 records, 0 errors
batch-07: 5 records, 0 errors
batch-08: 5 records, 0 errors
batch-09: 5 records, 0 errors
batch-10: 5 records, 0 errors
batch-11: 5 records, 0 errors
batch-12: 5 records, 0 errors
batch-13: 5 records, 0 errors
batch-14: 5 records, 0 errors
batch-15: 5 records, 0 errors
batch-16: 5 records, 0 errors
batch-17: 5 records, 0 errors

## Cross-checks (this import)
- 85 records, #57-141 contiguous, 0 duplicates, 0 missing.
- Identity vs staged records, inventory-85.csv and research-tracker.csv (card number, id, printed scientific name, printed common name): 0 conflicts.
- Taxonomy: 80 ACCEPTED, 5 SYNONYM (#107, #116, #123, #124, #126). #57, #123, #124 preserved as instructed (see ../TAXONOMY-NOTES.md).
- Profile staging (profiles/profiles-85.json): printed layer identical to staged record for all 85 = True; every source candidate verified=false = True; humanVerified=false on all 85.
- Claim totals reproduced exactly: 903 claims (TRADITIONAL_USE_ONLY 397, NOT_FOUND 365, SUPPORTED 100, PRECLINICAL 20, UNSUPPORTED 16, CONFLICTING 5).
- Release status: 0 of 85 releasable; all BLOCKED_HUMAN_REVIEW.
