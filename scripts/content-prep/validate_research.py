#!/usr/bin/env python3
"""Validate a returned research batch. Usage: validate_research.py FILE.json [--registry src/data/sources.json]
Checks: JSON Schema (schema/research-record.schema.json), then cross-checks the schema cannot express:
id/scientificName/cardNumber agree with inventory-85.csv; every sourceId resolves to this file's `sources` or the
registry; source ids unique and not already in the registry; no search-result URLs; dangerous look-alikes carry a risk;
every printed healing trait/usable part/preparation/compound on the card is covered by a claim / compoundsCheck.
Needs `pip install jsonschema`. Exit 1 on any error."""
import csv, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = HERE.rsplit('/scripts/', 1)[0]
HO = f'{REPO}/docs/expansion/content-prep/research-handoff'
import jsonschema
f = sys.argv[1]; data = json.load(open(f))
schema = json.load(open(f'{HO}/schema/research-record.schema.json'))
errs = [f"schema: {'/'.join(map(str, e.absolute_path))}: {e.message[:160]}" for e in jsonschema.Draft202012Validator(schema).iter_errors(data)]
inv = {int(r['card']): r for r in csv.DictReader(open(f'{HO}/inventory-85.csv'))}
drafts = {c['herb']['cardNumber']: c['herb'] for c in json.load(open(f'{HO}/drafts/draft-records-85.json'))['cards']}
reg = {s['id'] for s in json.load(open(f'{REPO}/src/data/sources.json'))['sources']}
mine = [s['id'] for s in data.get('sources', [])]
for i in set(mine):
    if mine.count(i) > 1: errs.append(f'duplicate source id {i}')
    if i in reg: errs.append(f'source id {i} already in registry (reference it without re-declaring)')
ok = set(mine) | reg
for s in data.get('sources', []):
    if re.search(r'(scholar\.google|pubmed\.ncbi\.nlm\.nih\.gov/\?term=|[?&](q|query|term|search)=)', s.get('url', '')): errs.append(f"{s['id']}: search-results URL is not a source")
def refs(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k.endswith('ourceIds') or k == 'sourceIds':
                for x in v:
                    yield x
            else: yield from refs(v)
    elif isinstance(o, list):
        for v in o: yield from refs(v)
for r in data.get('records', []):
    n = r.get('cardNumber'); e = lambda m: errs.append(f'#{n}: {m}')
    if n not in drafts: e('not a card in 57-141'); continue
    d = drafts[n]
    if r.get('id') != d['id']: e(f"id {r.get('id')} != {d['id']}")
    if r.get('scientificName') != d['scientificName']: e(f"scientificName {r.get('scientificName')} != {d['scientificName']}")
    for x in set(refs(r)):
        if x not in ok: e(f'sourceId {x} not declared in sources[] or the registry')
    for l in r.get('fieldNotes', {}).get('lookalikes', []):
        if l.get('dangerous') == 'yes' and not l.get('risk'): e(f"look-alike {l.get('commonName')} marked dangerous without risk")
    items = {(c['section'], c['item']) for c in r.get('claims', [])}
    for k, sec in (('healingTraits', 'traditionalUse'), ('preparations', 'preparations')):
        for t in d['back'][k]:
            if (sec, t) not in items: e(f'printed {k} item "{t}" has no claims[] entry (section {sec})')
    for t in d['back']['usableParts']:
        if not any(c['item'] == t for c in r.get('claims', [])): e(f'printed usable part "{t}" has no claims[] entry')
    cc = {c['printed'] for c in r.get('compoundsCheck', [])}
    for t in d['back']['compounds']:
        if t not in cc: e(f'printed compound "{t}" missing from compoundsCheck')
    if r.get('cautions', {}).get('genericLineJustified') and r['cautions'].get('siteCaution'): e('genericLineJustified with a siteCaution')
print(f"{len(data.get('records', []))} records, {len(errs)} errors")
for m in errs: print('ERROR', m)
sys.exit(1 if errs else 0)
