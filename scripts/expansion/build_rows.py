#!/usr/bin/env python3
"""Generate scripts/expansion/deck-rows-85.json from the staged, verified transcription
records (docs/expansion/content-prep/records/batch-*.json). Nothing is typed by hand and no
printed text is altered. Conflicts recorded on a record become knownCardIssues entries
(transcribed as printed, never corrected). Consumed by `build_deck.py --collection expansion`."""
import glob, json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent
rows, issues = [], {}
for f in sorted(glob.glob(str(REPO / "docs/expansion/content-prep/records/batch-*.json"))):
    for c in json.load(open(f, encoding="utf-8"))["cards"]:
        r = c["record"]
        rows.append({
            "cardNumber": r["cardNumber"], "commonName": r["commonName"],
            "scientificName": r["scientificName"], "rarity": r["rarity"], "season": r["season"],
            "uses": r["uses"], "stats": r["stats"], "back": r["back"],
        })
        if c["printed"].get("conflicts"):
            issues[str(r["cardNumber"])] = " ".join(c["printed"]["conflicts"])
rows.sort(key=lambda x: x["cardNumber"])
assert len(rows) == 85 and len({r["cardNumber"] for r in rows}) == 85
out = {"collectionId": "collection-02-draft", "rows": rows, "knownCardIssues": issues}
(Path(__file__).parent / "deck-rows-85.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"wrote {len(rows)} rows, {len(issues)} recorded issues")
