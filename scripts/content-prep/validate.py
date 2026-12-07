#!/usr/bin/env python3
"""Validates a staging batch against the 45-card herbs.json shape. Usage: validate.py BATCH.json [DRAFT_CARDS_DIR]
DRAFT_CARDS_DIR (optional) = tree holding expansion/cards/*/profile-draft.json; transcription is diffed against it."""
import json, sys, re, glob
REPO = __file__.rsplit('/scripts/', 1)[0]
deck = json.load(open(f'{REPO}/src/data/herbs.json'))
H = deck['herbs']; USES = set(deck['useLabels']); SEAS = set(deck['seasonLabels'])
PAIRS = {(h['rarity'], h['xp']) for h in H}
BACK = ['healingTraits','compounds','taste','aromatic','preparations','usableParts']
FORBID = re.compile(r'\b(identif\w*|edible|safe\w*|toxic|poison\w*|eat|eating|treat\w*|cure\w*|dose|lookalike|look-alike|medicin\w*)\b', re.I)
batch = json.load(open(sys.argv[1])); errs, warns = [], []
draft = {}
if len(sys.argv) > 2:
    for f in glob.glob(f'{sys.argv[2]}/expansion/cards/*/profile-draft.json'):
        d = json.load(open(f))['herb']; draft[d['cardNumber']] = d
live_ids = {h['id'] for h in H}; seen = set()
for c in batch['cards']:
    r = c['record']; n = r.get('cardNumber'); e = lambda m: errs.append(f'#{n}: {m}'); w = lambda m: warns.append(f'#{n}: {m}')
    need = {'id','cardNumber','commonName','scientificName','rarity','xp','season','uses','stats','back','sources'}
    if need - r.keys(): e(f'missing keys {sorted(need - r.keys())}')
    extra = set(r) - need
    if extra: e(f'keys outside herb shape {sorted(extra)}')
    if 'warning' in r: e('warning present: expansion cautions are editorial, not printed')
    if not 57 <= n <= 141: e('card number outside 57-141')
    if r['id'] in live_ids or r['id'] in seen: e('id collides')
    seen.add(r['id'])
    if r['id'] != re.sub(r'\s+', '-', r['scientificName'].lower()): e('id is not slug of scientific name')
    if not re.fullmatch(r'[A-Z][a-z]+ [a-z-]+', r['scientificName']): e('scientificName not "Genus epithet"')
    if c['printed']['scientificName'].lower() != r['scientificName'].lower(): e('printed vs record scientific name differ')
    if (r['rarity'], r['xp']) not in PAIRS: e('rarity/xp pair not in deck')
    if r['season'] not in SEAS: e('bad season')
    if len(r['uses']) != 2 or not set(r['uses']) <= USES: e('uses must be 2 valid keys')
    st = r['stats']
    if set(st) != {'water','sun','temperature'} or not all(isinstance(v, int) and 1 <= v <= 5 for v in st.values()): e('stats invalid')
    if st != c['printed']['pips']: e('stats differ from counted pips')
    if set(r['back']) != set(BACK): e('back keys differ')
    for k in BACK:
        v = r['back'].get(k, [])
        if not v or not all(isinstance(x, str) and x.strip() for x in v): e(f'back.{k} empty/non-string')
        if len(set(v)) != len(v): e(f'back.{k} duplicates')
    nh, nc = len(r['back']['healingTraits']), len(r['back']['compounds'])
    if not 4 <= nh <= 6: w(f'healing traits {nh} outside deck range 4-6')
    if nc != 4: w(f'{nc} compounds (deck: 4 on 44 of 45 cards)')
    a = c['assets']
    if not (a['front'] and a['back']): e('front/back path missing')
    L = c['learning']['questions']
    if len(L) < 3: e('knowledge check below MIN_QUESTIONS 3')
    for q in L:
        if len(set(q['options'])) != 4 or q['options'][q['answerIndex']] is None: e(f"q {q['id']} options")
        if FORBID.search(q['prompt']): e(f"q {q['id']} prompt touches a forbidden topic")
        if q['id'] == 'usable-part' and q['options'][q['answerIndex']] not in r['back']['usableParts']: e('usable-part answer not on card')
        if q['id'] == 'compound' and q['options'][q['answerIndex']] not in r['back']['compounds']: e('compound answer not on card')
        if q['id'] in ('usable-part','compound'):
            k = 'usableParts' if q['id'] == 'usable-part' else 'compounds'
            bad = [o for i, o in enumerate(q['options']) if i != q['answerIndex'] and o in r['back'][k]]
            if bad: e(f"q {q['id']} distractor is on this card {bad}")
    if n in draft:
        d = draft[n]
        for k in ('commonName','rarity','xp','season','uses','stats'):
            if d[k] != r[k]: e(f'differs from draft: {k}: {d[k]} vs {r[k]}')
        if d['scientificName'] != r['scientificName']: e('differs from draft: scientificName')
        for k in BACK:
            if d['back'][k] != r['back'][k]: e(f'differs from draft: back.{k}')
    if c['contentPrepStatus'] not in ('COMPLETE','UNFINISHED'): e('status')
print(f"{len(batch['cards'])} cards, {len(errs)} errors, {len(warns)} warnings")
for m in errs: print('ERROR', m)
for m in warns: print('warn ', m)
sys.exit(1 if errs else 0)
