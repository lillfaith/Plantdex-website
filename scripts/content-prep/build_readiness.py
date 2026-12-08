#!/usr/bin/env python3
"""Per-card expansion readiness matrix for #57-141. Reads only staged content-prep data; writes
docs/expansion/content-prep/expansion-readiness-85.csv and prints class counts. Nothing is activated or approved.
Run build_profiles.py and build_asset_inventory.py first.  Usage: python3 -I scripts/content-prep/build_readiness.py"""
import csv, glob, json, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = HERE.rsplit('/scripts/', 1)[0]
CP = f'{REPO}/docs/expansion/content-prep'
inv = {int(r['card']): r for r in csv.DictReader(open(f'{CP}/inventory-85.csv'))}
ast = {int(r['card']): r for r in csv.DictReader(open(f'{CP}/assets-inventory-85.csv'))}
tr = {int(r['cardNumber']): r for r in csv.DictReader(open(f'{CP}/research/research-tracker.csv'))}
gb = {int(r['card_number']): r for r in csv.DictReader(open(f'{CP}/research-handoff/reference/gbif-results.csv'))}
pf = {p['cardNumber']: p for p in json.load(open(f'{CP}/profiles/profiles-85.json'))['profiles']}
drafts = {c['herb']['cardNumber']: c for c in json.load(open(f'{CP}/research-handoff/drafts/draft-records-85.json'))['cards']}
rev = open(f'{CP}/research/MEDICINAL-AND-SAFETY-REVIEW.md').read()
prio = {}
for sec, label in zip(re.split(r'^## ', rev, flags=re.M)[1:4], ('P1 material hazard/misleading claim', 'P2 unresolved safety/identification', 'P3 nomenclature/owner decision')):
    for m in re.findall(r'^- #(\d+)', sec, flags=re.M): prio.setdefault(int(m), []).append(label.split()[0])
SYN = {107, 116, 123, 124, 126}
rows = []; cls = collections.Counter(); axis = collections.defaultdict(collections.Counter)
for n in range(57, 142):
    i, a, t, g, p = inv[n], ast[n], tr[n], gb[n], pf[n]
    gaps = p['gaps']; gk = {x.split(':')[0] for x in gaps}
    content_gap = sorted(gk & {'siteCaution', 'lookalikes', 'identification', 'habitat', 'habitatClass'})
    taxo = []
    if n in SYN: taxo.append('SYNONYM-CASE (see TAXONOMY-NOTES.md)')
    if g['t_pass'] != 'yes': taxo.append('GBIF synonym')
    if 'not independently checked' in json.dumps(p['layers']['6_taxonomy']['research']): taxo.append('POWO status not independently checked')
    comp = 'SPRITES CONFLICT' if a['sprite_sheet_idle'] == 'CONFLICT' else 'MISSING (no authored module, 0 of 3 stages)'
    ident = f"GBIF {'ACCEPTED' if g['t_pass']=='yes' else 'SYNONYM->'+g['accepted_name']}; ga_class {g['ga_class']}; {len(p['layers']['2_supplementalResearch']['identification'])} id features; {len(p['layers']['2_supplementalResearch']['lookalikes'])} look-alikes; scanner eligibility NOT enabled"
    reg = f"{'/'.join(drafts[n]['carried_from_the_record']['regions'])} provisional ecology-based; owner sign-off pending; habitat class {p['layers']['2_supplementalResearch']['habitatClassProposed'] or 'MISSING'} proposed"
    blockers = ['qualified botanical + medicinal-safety review pending (all 85)', 'owner approval to publish', 'collection id undeclared', 'sources unverified (0 verified)', 'no habitat/regional sign-off', 'web derivatives not built', 'no card-evidence band assigned']
    if content_gap: blockers.append('content gaps: ' + ', '.join(content_gap))
    if n in SYN: blockers.append('taxonomy ruling needed')
    if a['asset_status'] != 'NEEDS PROCESSING': blockers.append('assets: ' + a['asset_status'].lower())
    todo = []
    if a['main_cutout'] == 'MISSING': todo.append('main cutout (production source; app does not read it)')
    if a['tall_preview'] == 'MISSING': todo.append('tall preview (production source; app does not read it)')
    if a['card_base'] == 'MISSING': todo.append('art-less card base (production source; app does not read it)')
    todo.append('author 3-stage garden sprite module' if 'MISSING' in comp else 'resolve sprite approval conflict')
    if 'siteCaution' in gk: todo.append('research species-specific caution or reviewer-approved wording')
    if 'lookalikes' in gk: todo.append('research look-alikes')
    if 'identification' in gk: todo.append('identification features')
    if gk & {'habitat', 'habitatClass'}: todo.append('habitat prose/class')
    if n in SYN: todo.append('owner taxonomy ruling')
    cl = 'TAXONOMY-HOLD' if n in SYN else ('CONTENT-GAPS' if content_gap else 'CONTENT-STAGED')
    cls[cl] += 1; axis['assets'][a['asset_status']] += 1; axis['safety_priority'][','.join(prio.get(n, ['none']))] += 1
    axis['content_gap_cards'][bool(content_gap)] += 1
    rows.append({'card_no': n, 'name': inv[n]['common_name'], 'scientific_name': inv[n]['scientific_name'], 'readiness_class': cl,
                 'printed_completeness': i['content_prep_status'] + '; 6 back fields transcribed from art; none rewritten',
                 'research_import': f"IMPORTED, validation PASS, {t['researchStatus']}, confidence {pf[n]['review']['researchConfidence']}",
                 'profile_readiness': 'STAGED' + (f" with gaps ({'; '.join(gaps)})" if gaps else ', no gaps') + '; not applied to app',
                 'citation': f"{t['sourceCount']} source candidates, 0 verified; claims {t['claimStatusCounts']}",
                 'safety_review': f"PENDING qualified review; queue {','.join(prio.get(n, ['unlisted']))}; research caution {'PROPOSED' if 'siteCaution' not in gk else 'MISSING'}",
                 'taxonomy_issues': '; '.join(taxo) or 'none found',
                 'asset_completeness': a['asset_status'] + (f" ({a['blockers']})" if a['blockers'] else ''),
                 'companion_completeness': comp, 'identification_readiness': ident, 'regional_data': reg,
                 'outstanding_tasks': '; '.join(todo), 'release_blockers': '; '.join(blockers)})
with open(f'{CP}/expansion-readiness-85.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, list(rows[0])); w.writeheader(); w.writerows(rows)
print(dict(cls)); [print(k, dict(v)) for k, v in axis.items()]
