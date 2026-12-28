#!/usr/bin/env python3
"""Import the regional phenology research handoff into docs/while-away/regional-calendar.source.json.

    python3 scripts/while-away/import_phenology.py --source PlantDex-WYWA-Phenology-Research-Handoff.json          # check
    python3 scripts/while-away/import_phenology.py --source ... --write                                           # regenerate

WHAT THIS DOES NOT DO. It approves nothing, enables nothing and bundles nothing into the app. The output lives in docs/ and is never
read at runtime; `extract_calendar.py` copies only what the owner has approved (docs/while-away/calendar-approvals.json, empty today).

EVERY JOIN IS CHECKED, NOT TRUSTED. A record is accepted only when its rule id exists in the notification table, its card id and
taxon agree with that rule (rule id + exact scientific name), and its dates, precision and region parse. One failure fails the whole
import: a half-imported calendar would silently drop regional restrictions.

NOTHING IS REWRITTEN. Regional restriction (region_type/code/label), evidence quality, date precision, timing type, qualified-stage
requirement and the source's own notes are carried through verbatim. A record keeps its review and publish status as supplied.
"""
import argparse, hashlib, json, re, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RULES = ROOT / "docs/while-away/notification-rules.source.json"
OUT = ROOT / "docs/while-away/regional-calendar.source.json"

SCHEMA = "plantdex-wywa-phenology-handoff-v1"
KEEP = ["rule_id", "card_id", "plant", "catalog_taxon", "required_source_taxon", "rule_stage", "evidence_stage", "region_type", "region_code",
        "region_label", "start_month_day", "end_month_day", "date_precision", "timing_type", "source_url", "source_title", "evidence_summary",
        "notes", "evidence_quality", "qualified_stage_observation_required_before_firing", "calendar_review_status", "publish_status", "runtime_enabled"]
PRECISIONS = {"month", "partial_month", "meteorological_season", "week_of_month", "month_start_event_end", "year_round", "season_convention",
              "month_start_seasonal_end", "reported_day_range", "month_start_only"}
REGION_TYPES = {"state", "named_region", "locality"}
MD = re.compile(r"^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")
DAYS = {1: 31, 2: 29, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31}


def md_ok(value):
    if value is None:
        return True
    m = MD.match(value)
    return bool(m) and int(m.group(2)) <= DAYS[int(m.group(1))]


def build(source_path):
    raw = source_path.read_bytes()
    data = json.loads(raw)
    errors = []
    if data.get("schema_version") != SCHEMA:
        errors.append(f"schema_version {data.get('schema_version')!r} != {SCHEMA!r}")
    rules = {r["rule_id"]: r for r in json.loads(RULES.read_text())["rules"]}
    records = data["regional_calendar_records"]
    seen = Counter()
    out = []
    for rec in records:
        rid = rec.get("rule_id")
        rule = rules.get(rid)
        if rule is None:
            errors.append(f"{rid}: not in the notification table")
            continue
        if rule["trigger"] != "local_stage_start":
            errors.append(f"{rid}: only local_stage_start rules take a calendar (trigger is {rule['trigger']})")
        if rec["card_id"] != rule["card_id"]:
            errors.append(f"{rid}: card_id {rec['card_id']} != {rule['card_id']}")
        if rec["required_source_taxon"] != rule["source_taxon"]:
            errors.append(f"{rid}: taxon {rec['required_source_taxon']!r} != rule {rule['source_taxon']!r}")
        if rec["catalog_taxon"] != rule["catalog_taxon"]:
            errors.append(f"{rid}: catalog taxon {rec['catalog_taxon']!r} != rule {rule['catalog_taxon']!r}")
        if rec["date_precision"] not in PRECISIONS:
            errors.append(f"{rid}/{rec['region_code']}: unknown date_precision {rec['date_precision']!r}")
        if rec["region_type"] not in REGION_TYPES:
            errors.append(f"{rid}/{rec['region_code']}: unknown region_type {rec['region_type']!r}")
        if rec["region_type"] == "state" and not re.match(r"^[A-Z]{2}$", rec["region_code"]):
            errors.append(f"{rid}: state region_code {rec['region_code']!r}")
        for k in ("start_month_day", "end_month_day"):
            if not md_ok(rec.get(k)):
                errors.append(f"{rid}/{rec['region_code']}: {k} {rec.get(k)!r} is not a real month-day")
        if rec.get("start_month_day") is None and rec["timing_type"] != "no_defensible_distinct_onset":
            errors.append(f"{rid}/{rec['region_code']}: no start but timing_type {rec['timing_type']!r}")
        if rec.get("runtime_enabled") is not False:
            errors.append(f"{rid}/{rec['region_code']}: runtime_enabled must arrive false")
        if not re.match(r"^https?://\S+$", rec.get("source_url", "")):
            errors.append(f"{rid}/{rec['region_code']}: source_url")
        base = f"{rid}|{rec['region_code']}"
        seen[base] += 1
        key = base if seen[base] == 1 else f"{base}#{seen[base]}"  # a repeated key is kept, never merged
        out.append({"key": key, **{k: rec[k] for k in KEEP}})
    out.sort(key=lambda r: (r["card_id"], r["rule_id"], r["region_code"], r["key"]))
    summary = {
        "records": len(out),
        "rules": len({r["rule_id"] for r in out}),
        "cards": len({r["card_id"] for r in out}),
        "by_region_type": dict(Counter(r["region_type"] for r in out)),
        "state_codes": sorted({r["region_code"] for r in out if r["region_type"] == "state"}),
        "by_precision": dict(Counter(r["date_precision"] for r in out)),
        "qualified_stage_required": sum(1 for r in out if r["qualified_stage_observation_required_before_firing"]),
        "no_onset": sum(1 for r in out if r["start_month_day"] is None),
        "repeated_keys": sorted(k["key"] for k in out if "#" in k["key"]),
    }
    doc = {
        "schema_version": "plantdex-wywa-regional-calendar-v1",
        "imported_from": {"schema_version": data["schema_version"], "date_created": data.get("date_created"), "sha256": hashlib.sha256(raw).hexdigest()},
        "note": "Research of record, NOT runtime data. Every record arrives inert (runtime_enabled false, needs_editorial_review, draft_review). "
                "Only records approved in calendar-approvals.json reach the app, via scripts/while-away/extract_calendar.py.",
        "summary": summary,
        "records": out,
    }
    return doc, errors


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, type=Path)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    doc, errors = build(args.source)
    print(json.dumps(doc["summary"], indent=2))
    for e in errors[:40]:
        print("  ERROR", e)
    if errors:
        print(f"{len(errors)} error(s); nothing written")
        return 1
    text = json.dumps(doc, indent=1, ensure_ascii=False) + "\n"
    if args.write:
        OUT.write_text(text)
        print("wrote", OUT.relative_to(ROOT))
        return 0
    if not OUT.exists() or OUT.read_text() != text:
        print("regional-calendar.source.json is stale: run with --write")
        return 1
    print("regional-calendar.source.json is current")
    return 0


if __name__ == "__main__":
    sys.exit(main())
