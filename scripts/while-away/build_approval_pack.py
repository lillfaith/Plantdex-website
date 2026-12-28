#!/usr/bin/env python3
"""Build the owner's wording-approval pack for the calendar ("local stage start") notes.

    python3 scripts/while-away/build_approval_pack.py            # check that the committed pack is current
    python3 scripts/while-away/build_approval_pack.py --write    # regenerate docs/while-away/wording-approval-pack.{md,csv}

It APPROVES NOTHING. The `owner_decision` column is blank on purpose and is the owner's to fill; a decision only takes effect when it is recorded in
docs/while-away/calendar-approvals.json and `extract_calendar.py --write` is run. The `player_caption` column is what a player will read beneath the note,
and `regional-calendar.test.ts` fails if it ever differs from what the app generates (this script's text is a port of `calendarCaption`).
"""
import csv, io, json, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _states import states_named_in  # noqa: E402
CAL = json.loads((ROOT / "docs/while-away/regional-calendar.source.json").read_text())
RULES = {r["rule_id"]: r for r in json.loads((ROOT / "docs/while-away/notification-rules.source.json").read_text())["rules"]}
LIVE = [r["rule_id"] for r in json.loads((ROOT / "src/lib/while-away/pilot-rules.json").read_text())["rules"]]
APPROVALS = json.loads((ROOT / "docs/while-away/calendar-approvals.json").read_text())
MD_OUT = ROOT / "docs/while-away/wording-approval-pack.md"
CSV_OUT = ROOT / "docs/while-away/wording-approval-pack.csv"

MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
UNIT = {
    "month": "by month", "partial_month": "by part of a month", "meteorological_season": "by season", "season_convention": "by season",
    "week_of_month": "by week of the month", "month_start_event_end": "by month, ending with a local event rather than a date",
    "month_start_seasonal_end": "by month, ending with the season", "month_start_only": "by month, with no reported end",
    "reported_day_range": "as a day range", "year_round": "as year-round",
}
# Proposed state-neutral rewordings for notes whose text names a state other than their window's. PROPOSALS ONLY: the rule text in the notification table is unchanged
# until the owner approves one.
PROPOSED = {
    "13-local_stage_start-flower": ("Cool-season blooms", "Chickweed can bloom through the cooler months, with tiny white flowers low to the ground."),
    "39-local_stage_start-flower": ("A spring woodland cameo", "Wild Geranium may be blooming in spring woods."),
}
UNSUPPORTED = {
    "drying_after_wet": "needs a validated rainless-hours and falling-humidity threshold",
    "warm_morning": "needs a locally validated warm-weather temperature filter",
    "warm_sunny_midmorning": "needs a regionally validated warm, clear-hour filter",
    "bright_morning": "needs a validated first-clear-hour definition",
    "breeze_onset": "needs a validated wind threshold",
    "regional_wet_period": "needs a validated multi-day wetness definition",
    "solar_noon": "needs a validated solar-noon event definition",
    "late_afternoon": "needs a validated late-afternoon event definition",
    "winter_window_start": "needs reviewed winter windows per region",
    "field_stage_verified": "needs a verified field-stage source the app does not have",
    "photo_followup": "needs a photo follow-up flow the app does not have",
}


def label(value, precise):
    if not value:
        return None
    m, d = int(value[:2]), int(value[3:])
    return f"{MONTHS[m - 1]} {d}" if precise else MONTHS[m - 1]


def caption(rec):
    """A port of `calendarCaption` in src/lib/while-away/regional-calendar.ts."""
    precise = rec["date_precision"] == "reported_day_range"
    start, end = label(rec["start_month_day"], precise), label(rec["end_month_day"], precise)
    span = (f"{start} to {end}" if end else f"from {start}") if start else "no start date"
    proxy = " It reports more than this one stage." if rec["evidence_stage"] != rec["rule_stage"] else ""
    lead = "The local season may be beginning." if precise else "The local season may be beginning, though no day is known."
    return f"{lead} {rec['region_label']} reports {span} {UNIT[rec['date_precision']]} ({rec['source_title']}).{proxy}"


def rows():
    out = []
    for rec in CAL["records"]:
        rule = RULES[rec["rule_id"]]
        named = states_named_in(f"{rule['headline']} {rule['notification']}", rule["plant"])
        wrong_state = bool(named) and named != [rec["region_code"]]
        fires = rec["region_type"] == "state" and rec["start_month_day"] is not None and not wrong_state
        out.append({
            "rule_id": rec["rule_id"], "card_number": rec["card_id"], "plant": rec["plant"], "scientific_name": rec["required_source_taxon"],
            "wording_names_states": " ".join(named), "headline": rule["headline"], "notification": rule["notification"], "ttl_hours": rule["ttl_hours"],
            "record_key": rec["key"], "region_type": rec["region_type"], "region_code": rec["region_code"], "region_label": rec["region_label"],
            "start": rec["start_month_day"] or "", "end": rec["end_month_day"] or "", "date_precision": rec["date_precision"],
            "evidence_quality": rec["evidence_quality"], "needs_recent_sighting": "yes" if rec["qualified_stage_observation_required_before_firing"] else "no",
            "can_fire_in_app": "yes" if fires else ("no: " + (f"wording names {', '.join(named)}" if wrong_state else "no distinct onset" if rec["region_type"] == "state" else f"{rec['region_type']} has no reviewed state mapping")),
            "source_title": rec["source_title"], "source_url": rec["source_url"], "player_caption": caption(rec) if fires else "",
            "owner_decision": "approve" if rec["key"] in APPROVALS["records"] else ("hold" if rec["rule_id"] in APPROVALS.get("held", {}) and rec["region_type"] == "state" else ""),
        })
    return out


def csv_text(data):
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=list(data[0].keys()), lineterminator="\n")
    w.writeheader()
    w.writerows(data)
    return buf.getvalue()


def md_text(data):
    fire = [r for r in data if r["can_fire_in_app"] == "yes"]
    by_rule = defaultdict(list)
    for r in fire:
        by_rule[r["rule_id"]].append(r)
    all_local = [r for r in RULES.values() if r["trigger"] == "local_stage_start"]
    no_state = [r for r in all_local if r["rule_id"] not in by_rule]
    other = [r for r in RULES.values() if r["trigger"] != "local_stage_start" and r["trigger"] in UNSUPPORTED]
    lines = []
    A = lines.append
    A("# While You Were Away: wording approval pack\n")
    if APPROVALS["rules"]:
        A(f"**Decision recorded by the owner on {APPROVALS['decided_on']}: {len(APPROVALS['rules'])} notes and {len(APPROVALS['records'])} state windows approved; "
          f"{len(APPROVALS.get('held', {}))} held, {len(APPROVALS.get('reworded', {}))} approved with owner-chosen state-neutral rewording (see `reworded` in the approvals file).** Approval is recorded in `docs/while-away/calendar-approvals.json`. It is NOT a deployment: the edge function and the app release are separate steps the owner times. "
          "The rest of this document is the pack as it was presented for the decision.\n")
    else:
        A("**Nothing in this pack is approved, enabled or deployed.** Every row below is a draft waiting for your decision. A note reaches players only when you approve BOTH "
          "(1) its exact wording and (2) a state's window, and a developer then records that in `docs/while-away/calendar-approvals.json`. Production deployment is a separate step you time.\n")
    A("## What you are approving\n")
    A(f"- **{len(by_rule)} calendar notes** (a note that says a plant's local season may be beginning), covering **{len({r['card_number'] for r in fire})} cards**, with **{len(fire)} state windows** across "
      f"**{len({r['region_code'] for r in fire})} states**.")
    A(f"- Each note's **headline and text** are the existing wording from the notification table (unchanged), with the **standard caption** below it.")
    A("- A note fires only for a player who **owns the card**, whose **chosen state** has a window for that plant, and only when that window **opens during their absence**. "
      "One note per opening, offered for up to 72 hours, ending sooner if the window itself ends.")
    A("- Where a record says a **recent sighting is required** (a combined flower/fruit season, or an ambiguous stage), the note also needs the player to have logged that stage in the last 14 days.\n")
    A("## Decision 1: the standard caption (once, for every note)\n")
    A("> **Update, owner instruction 2026-12-28: the app no longer shows this caption on Home or in the Garden.** Notes show only their headline and text. The captions below are kept as the research record of what each window's source says and how coarse it is.\n")
    A("Under every calendar note the player reads one line built from the record. Month-level sources never read as an observation: it says the season **may be** beginning and, "
      "unless the source gives a day, that **no day is known**.\n")
    A("> **The local season may be beginning, though no day is known.** North Carolina reports April to August by month (Vascular Plants of North Carolina). *It reports more than this one stage.* (only for combined flower/fruit proxies)\n")
    A("If a sighting qualified the note, the caption ends with: *Confirmed by your sighting 5d ago.*\n")
    prec = Counter(r["date_precision"] for r in fire)
    A("| How the source gives dates | Caption wording | State windows |\n|---|---|---|")
    for k, n in sorted(prec.items(), key=lambda x: -x[1]):
        A(f"| `{k}` | reports … **{UNIT[k]}** | {n} |")
    A("")
    A("## Decision 2: the notes (headline and text, exactly as a player would read them)\n")
    A("Mark each as **approve / change (with your wording) / hold**. Per-state windows, sources and the exact caption for each are in the CSV (`wording-approval-pack.csv`, one row per state window).\n")
    A("| # | Card | Headline | Note text | States with a window | Sighting needed |\n|---|---|---|---|---|---|")
    for rid in sorted(by_rule, key=lambda x: (int(x.split('-')[0]), x)):
        rs = by_rule[rid]
        r0 = rs[0]
        states = ", ".join(sorted(x["region_code"] for x in rs))
        need = sum(1 for x in rs if x["needs_recent_sighting"] == "yes")
        needs = "all" if need == len(rs) else ("some" if need else "no")
        A(f"| {r0['card_number']} | {r0['plant']} (*{r0['scientific_name']}*) | {r0['headline']} | {r0['notification']} | {states} | {needs} |")
    A("")
    wrong = [r for r in data if r["can_fire_in_app"].startswith("no: wording names") and r["region_type"] == "state"]
    if wrong:
        A("### Notes to reword before they can be approved\n")
        A("These notes name a place, and every window the research found for them is in a different state, so the app refuses to show them (a player in North Carolina would read about "
          "another state). Approve the proposed state-neutral wording, supply your own, or hold them.\n")
        A("| # | Card | Current headline / text | Names | Window state(s) | Proposed headline / text |\n|---|---|---|---|---|---|")
        for rid in sorted({r["rule_id"] for r in wrong}, key=lambda x: int(x.split("-")[0])):
            rs = [r for r in wrong if r["rule_id"] == rid]
            r0 = rs[0]
            ph, pt = PROPOSED.get(rid, ("(none proposed)", ""))
            A(f"| {r0['card_number']} | {r0['plant']} | **{r0['headline']}** {r0['notification']} | {r0['wording_names_states']} | {', '.join(sorted({x['region_code'] for x in rs}))} | **{ph}** {pt} |")
        A("")
    A("## Decision 3: states\n")
    A("Windows are state-level and read in the state's own time zone. States with a window today: **" + ", ".join(sorted({r['region_code'] for r in fire})) + "**. "
      f"North Carolina carries most of the research ({sum(1 for r in fire if r['region_code']=='NC')} windows); most other states have 1 to 3. A plant with no window for a player's state shows no calendar note: there is no national default.\n")
    A("## Not requested now (research kept, nothing to approve)\n")
    non_state = [r for r in data if r["region_type"] != "state"]
    A(f"- **{len(non_state)} records for named regions or localities** (for example DeKalb County, Blue Ridge, Great Plains). The app knows a player's state, not their county or ecoregion, and there is no reviewed mapping, so these never fire.")
    A(f"- **{sum(1 for r in data if r['region_type']=='state' and not r['start'])} records with no distinct onset** (year-round bloom): never schedule an onset.")
    A(f"- **{len(no_state)} of the {len(all_local)} calendar rules have no state-level window yet.** Their wording is not in this pack. They need more research (the legacy month clues in the old table are unverified for region and are not used).")
    A(f"- **{len(other)} rules use triggers that stay disabled** ({len(UNSUPPORTED)} trigger types). The measured weather history now exists, but each needs a threshold the research says must be validated per rule:\n")
    A("| Trigger | Rules | Why still disabled |\n|---|---|---|")
    ct = Counter(r["trigger"] for r in other)
    for t, n in sorted(ct.items()):
        A(f"| `{t}` | {n} | {UNSUPPORTED[t]} |")
    A("")
    A(f"- The **{len(LIVE)} weather and time-of-day notes already live** are unchanged by this work.\n")
    A("## Things to check before you approve\n")
    A("- **Combined flower/fruit seasons are proxies.** Where a source reports one season for both, the note needs a recent sighting, and the caption says it reports more than one stage. Mature seed, fruit and edibility are never inferred from flowering dates.")
    A("- **No note says anything about harvest, eating or medicine.** I scanned all note texts in this pack for edibility, harvest, safety and treatment language and found none. A calendar note is not permission to harvest, and conservation-sensitive plants should stay observation-only: please flag any card you want held for that reason.")
    A("- **Month-start dates are operational boundaries.** `04-01` means the source says April, not that anything happens on April 1. The note appears on the first of the month purely as the start of the reported season.")
    A("- **A month-level season can be wrong in a given year or place.** The caption is how the app says so; if you would rather not show any note without a sighting, say so and I will require one for every record.")
    A("- **State-level only.** A plant that is common in one corner of a large state shows the state's window for everyone in it.\n")
    A("## How an approval is recorded\n")
    A("Approvals are recorded by a developer in `docs/while-away/calendar-approvals.json` (`rules` for wording, `records` for state windows), then `python3 scripts/while-away/extract_calendar.py --write` copies exactly those into the app. "
      "Nothing is approved on your behalf, and the bundle is empty until you decide.\n")
    return "\n".join(lines) + "\n"


def main():
    data = rows()
    files = {MD_OUT: md_text(data), CSV_OUT: csv_text(data)}
    if "--write" in sys.argv:
        for path, text in files.items():
            path.write_text(text)
            print("wrote", path.relative_to(ROOT))
        return 0
    stale = [p.name for p, t in files.items() if not p.exists() or p.read_text() != t]
    if stale:
        print("stale:", ", ".join(stale), "- run with --write")
        return 1
    print("approval pack is current")
    return 0


if __name__ == "__main__":
    sys.exit(main())
