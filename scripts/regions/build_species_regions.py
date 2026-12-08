#!/usr/bin/env python3
"""Build src/data/species-regions.json and the regional coverage docs.

    python3 -I scripts/regions/build_species_regions.py          # write
    python3 -I scripts/regions/build_species_regions.py --check  # exit 1 if the committed files are stale

GENERATED OUTPUT IS NEVER HAND-EDITED (src/data/species-regions.json, docs/release/expansion/regional-coverage-matrix.csv).
Everything is read from committed inputs, so the same inputs give the same bytes on any machine; the only
arithmetic is integer cell counts and one fixed-precision division, and every tie breaks on a sort key.

WHAT IT DECIDES, AND WHAT IT REFUSES TO.
Per species and per region of the owner's ten, one status:
  ESTABLISHED   well recorded in this region (strong records in states that lie mostly in it)
  OCCASIONAL    recorded, but only at the region's edge or weakly (a lens for "recorded only occasionally")
  INSUFFICIENT  the species' state-level evidence covers this region and holds no sufficient record. It is NOT absence.
  PENDING       the evidence needed to decide has not been collected
The owner's own per-card region codes ("Provisional ecology-based") are carried as `provisional` and are NEVER a
reason for ESTABLISHED/OCCASIONAL: a region listed there with no supporting record is INSUFFICIENT or PENDING, and a
region with strong records the list omits is kept and flagged. A habitat suggesting presence is not evidence of it.

EVIDENCE (all of it already in the repository, nothing retrieved here):
  45 printed cards   state-level GBIF strong records + WCVP-via-GBIF state lists (coord/region-membership-research,
                     retrieved 2026-11-24), all 49 states of the lower 48 + DC checked.
  85 expansion cards the Georgia survey only (scripts/ga_occurrence.py results, gbif-results.csv). One state is checked,
                     so most regions stay PENDING until a multi-state pass is run.
  Region geometry    the proposed EPA-Level-III-to-ten-region grid, measured against state outlines
                     (state_region_overlap.py). A state "speaks for" a region in proportion to how much of that state's
                     land lies in it, so a record somewhere in Georgia is strong for the Southeast and only marginal for
                     the Gulf & Atlantic Coastal Plain.
"""
import csv
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
INPUTS = os.path.join(HERE, 'inputs')
OUT_JSON = os.path.join(ROOT, 'src', 'data', 'species-regions.json')
DOC_DIR = os.path.join(ROOT, 'docs', 'release', 'expansion')
OUT_STATES = os.path.join(ROOT, 'src', 'data', 'species-states.json')
OUT_CSV = os.path.join(DOC_DIR, 'regional-coverage-matrix.csv')
OUT_MD = os.path.join(DOC_DIR, 'regional-coverage-matrix.md')

REGION_CODES = ['NF', 'NE', 'AP', 'SE', 'GC', 'MW', 'GP', 'RM', 'SW', 'PC']
STATUSES = ['ESTABLISHED', 'OCCASIONAL', 'INSUFFICIENT', 'PENDING']
HABITATS = ['woodland', 'meadow', 'wetland', 'wayside', 'garden']

# Thresholds. Stated here once and written into the JSON so a reader can see what a status meant.
MAJORITY = 0.5      # a state counts as "mostly in" a region at this share of its own land
ANCHOR = 0.10       # strong records in states MOSTLY inside a region establish it once those states hold this share of the REGION's land
MARGIN = 0.15       # a state is listed under a region in the state picker when this share of its land lies in it
EDGE = 0.05         # any record in states holding this share of a region's land is edge evidence
COVERED = 0.9       # share of a region's land inside checked states before "no record" can be read as INSUFFICIENT

SOURCES = {
    'owner-regions-139': {
        'label': 'Owner per-card regional assignments (provisional, ecology-based; not range-verified)',
        'url': 'docs/regions/proposed/recovered-card-regions-139.csv on coord/region-boundaries-research (from PlantDex_85_ALL_Corrections_Claude_Master.xlsx, sheet All 139 Regions)',
        'retrieved': '2026-11-25',
    },
    'gbif-state-occurrence': {
        'label': 'GBIF occurrence search, preserved specimens and human observations by US state (strong = at least 5 specimens or 100 observations)',
        'url': 'https://api.gbif.org/v1/occurrence/search?facet=gadmLevel1Gid',
        'retrieved': '2026-11-24',
    },
    'wcvp-via-gbif': {
        'label': 'WCVP checklist distributions as hosted by GBIF (listed, native or introduced; POWO itself was unreachable)',
        'url': 'https://www.gbif.org/dataset/f382f0ce-323a-4091-bb9f-add557f3a9a2',
        'retrieved': '2026-11-24',
    },
    'gbif-state-occurrence-85': {
        'label': 'GBIF occurrence counts by US state for the 85 expansion species (scripts/regions/collect_state_evidence_85.py, GitHub Actions run, same basis and strong rule as the printed deck)',
        'url': 'https://api.gbif.org/v1/occurrence/search?facet=gadmLevel1Gid',
        'retrieved': '2026-12-08',
    },
    'gbif-georgia-survey': {
        'label': 'Georgia GBIF survey (scripts/ga_occurrence.py rule: confirmed = at least 5 specimens or 100 observations)',
        'url': 'https://api.gbif.org/v1/occurrence/search?gadmGid=USA.11_1',
        'retrieved': '2026-12-07',
    },
    'epa-l3-region-grid': {
        'label': 'EPA Level III ecoregions mapped to the ten regions (proposed grid) measured against state outlines',
        'url': 'https://www.epa.gov/eco-research/ecoregions-north-america',
        'retrieved': '2026-11-25',
    },
    'habitat-classes-confirmed': {
        'label': 'Plantdex habitat classes for the printed deck (src/lib/habitat.ts, owner-confirmed)',
        'url': 'src/lib/habitat.ts',
        'retrieved': '2026-12-08',
    },
    'habitat-classes-profile': {
        'label': 'Habitat class and secondary as set in the reviewed expansion profile (content/expansion-85 @ b9f12870)',
        'url': 'docs/expansion/content-prep/profiles/profiles-85.json',
        'retrieved': '2026-12-08',
    },
}

STATE_ALIASES = {'Rhode I.': 'Rhode Island'}

STATE_CODES = {
    'Alabama': 'AL', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA', 'Colorado': 'CO', 'Connecticut': 'CT',
    'Delaware': 'DE', 'District of Columbia': 'DC', 'Florida': 'FL', 'Georgia': 'GA', 'Idaho': 'ID', 'Illinois': 'IL',
    'Indiana': 'IN', 'Iowa': 'IA', 'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD',
    'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS', 'Missouri': 'MO', 'Montana': 'MT',
    'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY',
    'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH', 'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA',
    'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT',
    'Vermont': 'VT', 'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY',
}


def rows(path):
    with open(path, encoding='utf-8', newline='') as f:
        return list(csv.DictReader(line for line in f if not line.startswith('#')))


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def split_units(text):
    return {STATE_ALIASES.get(u.strip(), u.strip()) for u in (text or '').split(';') if u.strip()}


def load_overlap():
    share, cells, region_cells, state_names = {}, {}, {}, set()
    for r in rows(os.path.join(INPUTS, 'state-region-overlap.csv')):
        n, c, total = r['state'], int(r['cells']), int(r['state_cells'])
        cells[(n, r['region'])] = c
        share[(n, r['region'])] = c / total
        region_cells[r['region']] = region_cells.get(r['region'], 0) + c
        state_names.add(n)
    return share, cells, region_cells, sorted(state_names)


def load_habitats_printed():
    text = open(os.path.join(ROOT, 'src', 'lib', 'habitat.ts'), encoding='utf-8').read()
    out = {}
    for m in re.finditer(r"^  '([a-z-]+)': \{\s*primary: '(\w+)'(?:,\s*secondary: '(\w+)')?", text, re.M):
        out[m.group(1)] = [h for h in (m.group(2), m.group(3)) if h]
    return out


def load_species():
    printed = json.load(open(os.path.join(ROOT, 'src', 'data', 'herbs.json'), encoding='utf-8'))
    printed = printed['herbs'] if 'herbs' in printed else printed['cards']
    expansion = json.load(open(os.path.join(ROOT, 'src', 'data', 'herbs-expansion.json'), encoding='utf-8'))['herbs']
    profiles = json.load(open(os.path.join(ROOT, 'docs', 'expansion', 'content-prep', 'profiles', 'profiles-85.json'), encoding='utf-8'))['profiles']
    prof = {p['id']: p['layers']['2_supplementalResearch'] for p in profiles}
    habitats_printed = load_habitats_printed()
    species = []
    for h in sorted(printed, key=lambda x: x['cardNumber']):
        species.append({'id': h['id'], 'cardNumber': h['cardNumber'], 'scientificName': h['scientificName'], 'set': 'printed',
                        'habitats': habitats_printed[h['id']], 'habitatSource': 'habitat-classes-confirmed'})
    for h in sorted(expansion, key=lambda x: x['cardNumber']):
        p = prof[h['id']]
        hab = [x for x in (p.get('habitatClassProposed'), p.get('habitatSecondary')) if x]
        species.append({'id': h['id'], 'cardNumber': h['cardNumber'], 'scientificName': h['scientificName'], 'set': 'expansion',
                        'habitats': hab, 'habitatSource': 'habitat-classes-profile' if hab else None})
    return species


def evidence_for(sp, occ45, ga85, st85, states_all):
    """-> (level by state, checked states, scope, basis note, source ids, caveat)"""
    if sp['set'] == 'printed':
        r = occ45[sp['id']]
        strong = split_units(r['gbif_strong_us_units'])
        listed = (split_units(r['wcvp_native_units']) | split_units(r['wcvp_introduced_units'])) & set(states_all)
        level = {s: 'strong' for s in strong & set(states_all)}
        for s in listed - set(level):
            level[s] = 'weak'
        scope = r['evidence_scope']
        srcs = ['gbif-state-occurrence'] + ([] if scope == 'genus' else ['wcvp-via-gbif'])
        return level, set(states_all), scope, 'state-level GBIF strong records' + ('' if scope == 'genus' else ' and WCVP state lists') + ('; genus-level (the card names a genus)' if scope == 'genus' else ''), srcs, False
    g = ga85[sp['id']]
    synonym = g['t_pass'] != 'yes'
    level = {}
    for st, (spec, obs) in st85[sp['id']]['states'].items():
        if st in states_all:
            level[st] = 'strong' if (spec >= 5 or obs >= 100) else 'weak' if (spec + obs) >= 1 else None
    level = {k: v for k, v in level.items() if v}
    return level, set(states_all), 'species', 'state-level GBIF records, all states checked' + ('; name is a GBIF synonym, count is for the synonym' if synonym else ''), ['gbif-state-occurrence-85'], synonym


def decide(code, level, checked, share, cells, region_cells):
    total = region_cells.get(code, 0)
    if total == 0:
        return 'PENDING', 'none', 'region has no mapped land', {}
    strong_cells = sum(cells.get((s, code), 0) for s, lv in level.items() if lv == 'strong')
    any_cells = sum(cells.get((s, code), 0) for s in level)
    checked_cells = sum(cells.get((s, code), 0) for s in checked)
    anchor_cells = sum(cells.get((s, code), 0) for s, lv in level.items()
                       if lv == 'strong' and share.get((s, code), 0.0) >= MAJORITY)
    anchor = anchor_cells / total
    cov = {
        'strongCoverage': round(strong_cells / total, 3),
        'anyCoverage': round(any_cells / total, 3),
        'checkedCoverage': round(checked_cells / total, 3),
        'anchorCoverage': round(anchor, 3),
    }
    if anchor >= ANCHOR:
        return 'ESTABLISHED', 'm', 'strong records in states that lie mostly inside this region', cov
    if any_cells / total >= EDGE:
        return 'OCCASIONAL', 'l', 'records only in part of this region, or only weak records', cov
    if checked_cells / total >= COVERED:
        return 'INSUFFICIENT', 'none', 'states covering this region hold no sufficient record', cov
    return 'PENDING', 'none', 'states covering this region have not been checked', cov


def main():
    check = '--check' in sys.argv
    share, cells, region_cells, states_all = load_overlap()
    occ45 = {r['herb_id']: r for r in rows(os.path.join(INPUTS, 'occurrence-evidence-45.csv'))}
    ga85 = {r['id']: r for r in rows(os.path.join(INPUTS, 'gbif-results-85.csv'))}
    st85 = json.load(open(os.path.join(INPUTS, 'state-evidence-85.json'), encoding='utf-8'))
    legend = {r['code']: r['name_exact_from_regionNames'] for r in rows(os.path.join(INPUTS, 'region-legend.csv'))}
    assert list(legend) == REGION_CODES, 'region legend must be exactly the owner ten, in order'
    owner = {}
    for r in rows(os.path.join(INPUTS, 'recovered-card-regions-139.csv')):
        owner[int(r['Card #'])] = {c.strip() for c in r['Regions (codes)'].split(',') if c.strip()}
    species = load_species()
    out_species, csv_rows = [], []
    state_conf, state_occ = {n: [] for n in states_all}, {n: [] for n in states_all}
    for sp in species:
        prov = owner.get(sp['cardNumber'])
        assert prov is not None, f'no owner region row for card {sp["cardNumber"]} {sp["scientificName"]}'
        assert prov <= set(REGION_CODES), f'invented region code on card {sp["cardNumber"]}'
        level, checked, scope, basis, srcs, synonym = evidence_for(sp, occ45, ga85, st85, states_all)
        if True:
            for st, lv in level.items():
                (state_conf if lv == 'strong' else state_occ)[st].append(sp['id'])
        regions = {}
        for code in REGION_CODES:
            status, conf, why, cov = decide(code, level, checked, share, cells, region_cells)
            listed = code in prov
            if status == 'ESTABLISHED':
                confidence = 'high' if (scope == 'species' and cov['checkedCoverage'] >= COVERED and listed and not synonym) else 'medium'
            elif status == 'OCCASIONAL':
                confidence = 'low'
            else:
                confidence = 'none'
            if synonym and confidence == 'high':
                confidence = 'medium'
            supported = status in ('ESTABLISHED', 'OCCASIONAL')
            agreement = ('provisional-and-evidence' if listed else 'evidence-only') if supported else ('provisional-unsupported' if listed else 'neither')
            regions[code] = [status, confidence, listed]
            csv_rows.append([sp['cardNumber'], sp['id'], code, status, confidence, 'yes' if listed else 'no', agreement, cov['anchorCoverage'], cov['strongCoverage'], cov['checkedCoverage'], why])
        out_species.append({
            'id': sp['id'], 'cardNumber': sp['cardNumber'], 'scientificName': sp['scientificName'], 'set': sp['set'],
            'habitats': sp['habitats'], 'habitatSource': sp['habitatSource'],
            'evidenceScope': scope, 'evidenceBasis': basis,
            'sources': srcs + ['epa-l3-region-grid', 'owner-regions-139'],
            'researchDate': '2026-11-24' if sp['set'] == 'printed' else '2026-12-08',
            'provisionalRegions': [c for c in REGION_CODES if c in prov],
            'regions': regions,
        })
    data = {
        '$comment': 'GENERATED by scripts/regions/build_species_regions.py. Never hand-edit; edit the inputs or the script and re-run. A region cell is [status, confidence, ownerProvisional]. A status is evidence, never a promise a plant grows where you stand, and INSUFFICIENT/PENDING mean "not established here", not "absent".',
        'schema': 1,
        'collectibleCount': len(out_species),
        'regions': [{'code': c, 'name': legend[c]} for c in REGION_CODES],
        'statuses': STATUSES,
        'thresholds': {'majorityShare': MAJORITY, 'anchorShare': ANCHOR, 'edgeShare': EDGE, 'coveredShare': COVERED},
        'inputs': {name: sha(os.path.join(INPUTS, name)) for name in sorted(os.listdir(INPUTS))},
        'sources': SOURCES,
        'species': out_species,
    }
    head = json.dumps({k: v for k, v in data.items() if k != 'species'}, indent=1, ensure_ascii=False)
    body = ',\n'.join('  ' + json.dumps(sp, separators=(',', ':'), ensure_ascii=False) for sp in out_species)
    text = head[:-2] + ',\n "species": [\n' + body + '\n ]\n}\n'
    csv_text = 'card,id,region,status,confidence,owner_provisional,agreement,anchor_coverage,strong_coverage,checked_coverage,reason\n' + ''.join(','.join(f'"{x}"' if ',' in str(x) else str(x) for x in r) + '\n' for r in csv_rows)
    md = matrix_md(out_species)
    states_text = states_json(state_conf, state_occ, share, ga85)
    targets = [(OUT_JSON, text), (OUT_STATES, states_text), (OUT_CSV, csv_text), (OUT_MD, md)]
    if check:
        stale = [p for p, t in targets if not os.path.exists(p) or open(p, encoding='utf-8').read() != t]
        if stale:
            print('stale: ' + ', '.join(stale), file=sys.stderr)
            sys.exit(1)
        return
    os.makedirs(DOC_DIR, exist_ok=True)
    for p, t in targets:
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(t)
    print(f'{len(out_species)} species x {len(REGION_CODES)} regions', file=sys.stderr)


def georgia_survey_ids():
    """The existing Georgia state list, preserved exactly: the printed species survey in region-species.ts plus the expansion survey."""
    text = open(os.path.join(ROOT, 'src', 'lib', 'region-species.ts'), encoding='utf-8').read()
    conf, occ = [], []
    for m in re.finditer(r"\{ herbId: '([a-z-]+)', occurrence: '(\w+)'", text):
        (conf if m.group(2) == 'confirmed' else occ if m.group(2) == 'likely' else []).append(m.group(1))
    return conf, occ


def states_json(state_conf, state_occ, share, ga85):
    gconf, gocc = georgia_survey_ids()
    for r in sorted(ga85.values(), key=lambda x: int(x['card_number'])):
        (gconf if r['ga_class'] == 'confirmed' else gocc if r['ga_class'] == 'likely' else []).append(r['id'])
    state_conf['Georgia'], state_occ['Georgia'] = sorted(set(gconf)), sorted(set(gocc))
    out = []
    for name in sorted(state_conf):
        regs = [c for c in REGION_CODES if share.get((name, c), 0.0) >= MARGIN]
        out.append({'code': STATE_CODES[name], 'name': name, 'regions': regs,
                    'basis': 'georgia-survey' if name == 'Georgia' else 'state-evidence',
                    'confirmed': sorted(set(state_conf[name])),
                    'occasional': sorted(state_occ[name])})
    head = {'$comment': 'GENERATED by scripts/regions/build_species_regions.py. Never hand-edit. Species recorded in a state, for the optional state filter. Georgia is the Georgia survey; every other state is from state-level GBIF (and WCVP for the printed deck) evidence. Absence from a list is "no record", never "unlikely".',
            'schema': 1, 'marginShare': MARGIN}
    body = ',\n'.join('  ' + json.dumps(x, separators=(',', ':'), ensure_ascii=False) for x in out)
    return json.dumps(head, indent=1, ensure_ascii=False)[:-2] + ',\n "states": [\n' + body + '\n ]\n}\n'


def matrix_md(species):
    lines = ['# Regional coverage matrix (130 collectible plants x 10 regions)', '',
             'GENERATED by `scripts/regions/build_species_regions.py` from `src/data/species-regions.json`. Do not hand-edit.',
             'The cell-by-cell data (with confidence, the owner provisional flag and the evidence figures) is `regional-coverage-matrix.csv`.',
             'E = ESTABLISHED, O = OCCASIONAL, I = INSUFFICIENT (no sufficient record; not absence), P = PENDING (evidence not yet collected).',
             'A lower-case `*` after the letter marks a region the owner\'s provisional list names.', '']
    totals = {c: {s: 0 for s in STATUSES} for c in REGION_CODES}
    for sp in species:
        for c in REGION_CODES:
            totals[c][sp['regions'][c][0]] += 1
    lines += ['## Totals per region', '', '| Region | Established | Occasional | Insufficient | Pending |', '|---|---:|---:|---:|---:|']
    for c in REGION_CODES:
        t = totals[c]
        lines.append(f'| {c} | {t["ESTABLISHED"]} | {t["OCCASIONAL"]} | {t["INSUFFICIENT"]} | {t["PENDING"]} |')
    for title, which in (('Printed deck (45)', 'printed'), ('Expansion draft (85)', 'expansion')):
        lines += ['', f'## {title}', '', '| # | Species | ' + ' | '.join(REGION_CODES) + ' |', '|---:|---|' + '---|' * len(REGION_CODES)]
        for sp in species:
            if sp['set'] != which:
                continue
            cells_ = [sp['regions'][c][0][0] + ('*' if sp['regions'][c][2] else '') for c in REGION_CODES]
            lines.append(f'| {sp["cardNumber"]} | {sp["scientificName"]} | ' + ' | '.join(cells_) + ' |')
    return '\n'.join(lines) + '\n'


if __name__ == '__main__':
    main()
