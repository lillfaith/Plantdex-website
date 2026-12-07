#!/usr/bin/env python3
"""Gate T (taxonomy) and the Georgia occurrence rule for expansion cards #57-141.

READ-ONLY. Queries GBIF's public keyless API, writes one CSV, decides nothing. Reuses
`classify` and the thresholds from `scripts/ga_occurrence.py` so there is ONE rule
(>=5 preserved specimens OR >=100 human observations = confirmed; zero records is
`insufficient`, never `unlikely`).

Gate T passes only when GBIF's backbone returns matchType EXACT, rank SPECIES and status
ACCEPTED for the printed binomial. A synonym, fuzzy, higher-rank or unmatched name fails
and names why. GA is a QUEST-use fact, not a profile gate.

    python3 scripts/expansion/gbif_gates.py --self-test      # no network
    python3 scripts/expansion/gbif_gates.py --out build/expansion-gbif-gates.csv [--limit N]

api.gbif.org is blocked from the editing sandbox; run it in GitHub Actions.
"""
from __future__ import annotations

import argparse
import csv
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import ga_occurrence as ga  # noqa: E402

INVENTORY = HERE.parent.parent / "docs" / "expansion" / "audit" / "inventory.csv"
FIELDS = ["card_number", "id", "common_name", "printed_name", "t_pass", "t_reason",
          "match_type", "rank", "status", "accepted_name", "gbif_id",
          "specimens", "observations", "ga_class", "ga_why", "seasons", "error"]


def cards(path: Path = INVENTORY) -> list[dict]:
    with path.open(newline="") as fh:
        rows = list(csv.DictReader(fh))
    return [r for r in rows if r["scientific_name"] and " spp." not in r["scientific_name"]]


def taxonomy_gate(match: dict) -> tuple[bool, str]:
    mt, rank, status = match.get("matchType"), match.get("rank"), match.get("status")
    if not match.get("usageKey") or mt in (None, "NONE"):
        return False, "no backbone match"
    if mt != "EXACT":
        return False, f"matchType {mt}, not EXACT"
    if rank != "SPECIES":
        return False, f"rank {rank}, not SPECIES"
    if status != "ACCEPTED":
        accepted = match.get("species") or match.get("canonicalName") or "?"
        return False, f"status {status} (accepted: {accepted})"
    return True, "EXACT, SPECIES, ACCEPTED"


def survey_card(gid: str, name: str, get=None) -> dict:
    get = get or ga.get
    match = get(ga.MATCH, {"name": name, "strict": "false"})
    ok, why = taxonomy_gate(match)
    row = {"t_pass": "yes" if ok else "no", "t_reason": why,
           "match_type": match.get("matchType", ""), "rank": match.get("rank", ""),
           "status": match.get("status", ""),
           "accepted_name": match.get("species") or match.get("canonicalName") or "",
           "gbif_id": str(match.get("usageKey", "") or "")}
    if not match.get("usageKey"):
        return row
    key = match["usageKey"]

    def count(**extra) -> dict:
        return get(ga.OCCURRENCE, {"taxonKey": key, "gadmGid": gid, "limit": 0, **extra})

    spec = count(basisOfRecord="PRESERVED_SPECIMEN")["count"]
    obs = count(basisOfRecord="HUMAN_OBSERVATION")["count"]
    months = {}
    for f in count(facet="month", facetLimit=12).get("facets", []):
        if f.get("field") == "MONTH":
            for it in f.get("counts", []):
                months[int(it["name"])] = int(it["count"])
    cls, cwhy = ga.classify(spec, obs)
    seasons, _ = ga.seasons_from(months)
    row.update(specimens=spec, observations=obs, ga_class=cls, ga_why=cwhy,
               seasons=" ".join(seasons))
    return row


def run(out: Path, limit: int | None, get=None, sleep: float = 0.3) -> list[dict]:
    gid = ga.georgia_gid() if get is None else "USA.11_1"
    rows = []
    for c in cards()[: limit or None]:
        base = {"card_number": c["card_number"], "id": c["id"], "common_name": c["common_name"],
                "printed_name": c["scientific_name"]}
        try:
            base.update(survey_card(gid, c["scientific_name"], get))
        except Exception as error:  # one bad card must not hide the other 84
            base.update(t_pass="", t_reason="not run", error=str(error)[:120])
        rows.append(base)
        print("ROW|" + "|".join(str(base.get(k, "")) for k in FIELDS), flush=True)
        time.sleep(sleep)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    return rows


def self_test() -> int:
    import unittest
    import test_gbif_gates
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_gbif_gates)
    return 0 if unittest.TextTestRunner(verbosity=1).run(suite).wasSuccessful() else 1


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", default="build/expansion-gbif-gates.csv")
    p.add_argument("--limit", type=int)
    p.add_argument("--self-test", action="store_true")
    a = p.parse_args()
    if a.self_test:
        return self_test()
    rows = run(Path(a.out), a.limit)
    print(f"{len(rows)} cards; T pass {sum(r.get('t_pass') == 'yes' for r in rows)}; "
          f"GA confirmed {sum(r.get('ga_class') == 'confirmed' for r in rows)}; wrote {a.out}")
    print("THIS DECIDES NOTHING. A human reads it.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
