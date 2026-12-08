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
P1 = set(int(m) for m in re.findall(r'^- #(\d+)', re.split(r'^## ', rev, flags=re.M)[1], flags=re.M))
# Card track vs companion track (owner, 2026-12-08): companion sprites never gate a card. REQUIRED card gates are
# safety, identification, accuracy and human review; optional profile content is added incrementally.
UNIVERSAL_GATES = ['E: qualified botanical + medicinal-safety review sign-off (per card)', 'E: owner per-card activation approval',
                   'A: web derivatives 800/400/112/crop built by existing scripts', 'B: collectible-collection architecture in app (shared, once)']
ccls = collections.Counter(); comp_cls = collections.Counter()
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
    s2 = p['layers']['2_supplementalResearch']; open_g = []; optional = []
    if n in SYN: open_g.append('E: taxonomy ruling (scanner identity)')
    if not i['content_prep_status'].startswith('COMPLETE'): open_g.append('accuracy: printed transcription unfinished')
    if a['front_png'] != 'READY': open_g.append('E: owner art approval + licence record')
    if len(s2['identification']) < 3: open_g.append('D-required: >=3 sourced identification features')
    if n in P1 and 'siteCaution' in gk: open_g.append('D-required: species-specific caution for a P1 hazard (reviewer-approved)')
    if n in P1 and 'lookalikes' in gk: open_g.append('E: reviewer decides whether a look-alike entry is required (P1 card)')
    if 'lookalikes' in gk and n not in P1: optional.append('look-alikes')
    if 'siteCaution' in gk and n not in P1: optional.append('species-specific caution (reviewer may still require)')
    if gk & {'habitat', 'habitatClass'}: optional.append('habitat prose/class (card ships unassigned in habitat filters until added)')
    optional += ['regional range sign-off', 'unverified supplemental sources stay uncited until verified', 'NOT_FOUND claim follow-up']
    for k, lab in (('main_cutout', 'main cutout'), ('tall_preview', 'tall preview'), ('card_base', 'card base')):
        if a[k] == 'MISSING': optional.append(lab + ' (not read by app)')
    hard = [g for g in open_g if not g.startswith('E: reviewer') and not g.startswith('E: owner art')]
    ctrack = 'CARD-HOLD-TAXONOMY' if n in SYN else ('CARD-NEEDS-REQUIRED-CONTENT' if hard else 'CARD-REVIEW-READY')
    ccls[ctrack] += 1
    ctrack_comp = 'COMPANION-CONFLICT (approval ruling)' if 'CONFLICT' in comp else 'COMPANION-NOT-STARTED'
    comp_cls[ctrack_comp] += 1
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
                 'outstanding_tasks': '; '.join(todo), 'release_blockers': '; '.join(blockers),
                 'card_track': ctrack, 'card_gates_open': '; '.join(open_g + UNIVERSAL_GATES),
                 'card_optional_followups': '; '.join(optional),
                 'companion_track': ctrack_comp,
                 'companion_fallback': 'shared planted-seed placeholder "Companion coming soon"; earned stage kept and shown in words; real sprite appears automatically at earned stage when approved',
                 'companion_blocks_card': 'no'})
with open(f'{CP}/expansion-readiness-85.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, list(rows[0])); w.writeheader(); w.writerows(rows)
print(dict(cls)); print('card track', dict(ccls)); print('companion track', dict(comp_cls)); [print(k, dict(v)) for k, v in axis.items()]
