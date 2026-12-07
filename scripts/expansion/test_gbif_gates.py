"""Canned-response tests; no network."""
import csv
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gbif_gates as g  # noqa: E402

OK = {"usageKey": 1, "matchType": "EXACT", "rank": "SPECIES", "status": "ACCEPTED",
      "species": "Eupatorium perfoliatum"}


def fake(match, spec=0, obs=0, months=None):
    def get(url, params):
        if url == g.ga.MATCH:
            return match
        if params.get("facet") == "month":
            return {"count": spec + obs, "facets": [{"field": "MONTH", "counts": [
                {"name": str(m), "count": str(c)} for m, c in (months or {}).items()]}]}
        b = params.get("basisOfRecord")
        return {"count": spec if b == "PRESERVED_SPECIMEN" else obs}
    return get


class Gates(unittest.TestCase):
    def test_exact_species_accepted_passes(self):
        self.assertTrue(g.taxonomy_gate(OK)[0])

    def test_failures_name_reason(self):
        self.assertIn("no backbone", g.taxonomy_gate({"matchType": "NONE"})[1])
        self.assertIn("FUZZY", g.taxonomy_gate({**OK, "matchType": "FUZZY"})[1])
        self.assertIn("GENUS", g.taxonomy_gate({**OK, "rank": "GENUS"})[1])
        syn = g.taxonomy_gate({**OK, "status": "SYNONYM", "species": "Myrica cerifera"})
        self.assertFalse(syn[0])
        self.assertIn("Myrica cerifera", syn[1])

    def test_occurrence_rule_thresholds(self):
        self.assertEqual(g.survey_card("G", "x", fake(OK, spec=5))["ga_class"], "confirmed")
        self.assertEqual(g.survey_card("G", "x", fake(OK, spec=4, obs=99))["ga_class"], "likely")
        self.assertEqual(g.survey_card("G", "x", fake(OK, obs=100))["ga_class"], "confirmed")

    def test_zero_is_insufficient_never_unlikely(self):
        self.assertEqual(g.survey_card("G", "x", fake(OK))["ga_class"], "insufficient")

    def test_unmatched_skips_counts(self):
        r = g.survey_card("G", "x", fake({"matchType": "NONE"}))
        self.assertEqual((r["t_pass"], "ga_class" in r), ("no", False))

    def test_seasons(self):
        r = g.survey_card("G", "x", fake(OK, obs=100, months={6: 60, 7: 40}))
        self.assertEqual(r["seasons"], "summer")

    def test_inventory_has_85_cards(self):
        self.assertEqual(len(g.cards()), 85)

    def test_run_writes_csv_and_survives_error(self):
        calls = {"n": 0}

        def get(url, params):
            calls["n"] += 1
            if calls["n"] == 1:
                raise RuntimeError("boom")
            return fake(OK, spec=6)(url, params)
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "o.csv"
            rows = g.run(out, 2, get=get, sleep=0)
            self.assertEqual(rows[0]["error"], "boom")
            self.assertEqual(rows[1]["ga_class"], "confirmed")
            self.assertEqual(len(list(csv.DictReader(out.open()))), 2)


if __name__ == "__main__":
    unittest.main()
