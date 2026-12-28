#!/usr/bin/env python3
"""Validate every rule record in the notification table and extract ONLY the pilot rows.

    python3 scripts/while-away/extract_pilot_rules.py            # check that pilot-rules.json is current
    python3 scripts/while-away/extract_pilot_rules.py --write    # regenerate it

All 201 records are validated structurally; only the player-facing rules are copied into the app bundle.
The other 196 stay in docs/while-away/ and are never read at runtime (they are inactive by construction).
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "docs/while-away/notification-rules.source.json"
OUT = ROOT / "src/lib/while-away/pilot-rules.json"
PILOT = ["1-rain_onset-flower", "1-rain_onset-mature_seed", "9-overcast_onset-leaf", "9-sunset-leaf", "13-rain_onset-flower", "14-rain_onset-mature_seed", "21-local_morning-flower", "65-local_morning-flower", "73-overcast_onset-flower", "73-sunset-flower", "80-sunset-leaf", "102-overcast_onset-flower", "102-sunset-flower", "126-local_morning-flower"]
REQUIRED = ["rule_id", "card_id", "plant", "catalog_taxon", "source_taxon", "trigger", "user_elements", "event_condition", "eligibility",
            "signal_data", "evidence_window", "priority", "ttl_hours", "notification", "source_title", "source_url", "evidence_type",
            "publish_status", "implementation_notes", "headline", "expanded_action", "action_target"]
KEEP = ["rule_id", "card_id", "plant", "catalog_taxon", "source_taxon", "trigger", "priority", "ttl_hours", "headline", "notification",
        "expanded_action", "action_target", "source_title", "source_url", "evidence_type", "signal_data", "implementation_notes"]


def validate(rules):
    errors = []
    ids = [r.get("rule_id") for r in rules]
    if len(ids) != len(set(ids)):
        errors.append("duplicate rule_id")
    for r in rules:
        rid = r.get("rule_id")
        for k in REQUIRED:
            if r.get(k) in (None, ""):
                errors.append(f"{rid}: missing {k}")
        if r.get("priority") not in (3, 4, 5):
            errors.append(f"{rid}: priority {r.get('priority')}")
        ttl = r.get("ttl_hours")
        if not isinstance(ttl, (int, float)) or ttl <= 0:
            errors.append(f"{rid}: ttl_hours {ttl}")
        if not isinstance(r.get("card_id"), int):
            errors.append(f"{rid}: card_id not int")
        elif not str(rid).startswith(f"{r['card_id']}-"):
            errors.append(f"{rid}: rule_id does not start with card_id")
        if r.get("publish_status") != "draft_review":
            errors.append(f"{rid}: publish_status {r.get('publish_status')}")
        if not re.match(r"^https?://\S+$", str(r.get("source_url", ""))):
            errors.append(f"{rid}: source_url")
    return errors


def main():
    rules = json.loads(SOURCE.read_text())["rules"]
    errors = validate(rules)
    print(f"records={len(rules)} cards={len({r['card_id'] for r in rules})} errors={len(errors)}")
    for e in errors[:20]:
        print("  ", e)
    if errors:
        return 1
    by_id = {r["rule_id"]: r for r in rules}
    missing = [i for i in PILOT if i not in by_id]
    if missing:
        print("missing pilot rules:", missing)
        return 1
    out = {"schema_version": 1, "note": "TEST pilot allowlist. Extracted by scripts/while-away/extract_pilot_rules.py. Source rows are draft_review; the app approves them by id in rules.ts.",
           "rules": [{k: by_id[i][k] for k in KEEP} for i in PILOT]}
    text = json.dumps(out, indent=2, ensure_ascii=False) + "\n"
    if "--write" in sys.argv:
        OUT.write_text(text)
        print("wrote", OUT.relative_to(ROOT))
        return 0
    if not OUT.exists() or OUT.read_text() != text:
        print("pilot-rules.json is stale: run with --write")
        return 1
    print("pilot-rules.json is current")
    return 0


if __name__ == "__main__":
    sys.exit(main())
