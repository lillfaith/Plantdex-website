#!/usr/bin/env python3
"""Map the imported research return onto the EXISTING D2.3 Plant Profile data model, as STAGED data only.

Reads : docs/expansion/content-prep/records/batch-*.json   (printed layer, verified against the art; never modified)
        docs/expansion/content-prep/research/batches/*.json (supplemental research; never modified)
Writes: docs/expansion/content-prep/profiles/profiles-85.json
        docs/expansion/content-prep/profiles/sources-candidates.json   (every entry verified:false)
        docs/expansion/content-prep/profiles/profile-gaps.csv          (what is explicitly missing, per card)
Touches NO app code. Rules: printed text is carried verbatim as its own layer; nothing is upgraded (a claim's evidence
standing is only ever mapped DOWN to the weakest reading its status supports); NOT_FOUND is kept as unresolved, never
dropped; nothing is marked human-verified; a missing caution stays MISSING and is never replaced with a safety line.
Usage: python3 -I scripts/content-prep/build_profiles.py
"""
import csv, glob, json, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = HERE.rsplit('/scripts/', 1)[0]
CP = f'{REPO}/docs/expansion/content-prep'; OUT = f'{CP}/profiles'; os.makedirs(OUT, exist_ok=True)
staged = {}
for f in sorted(glob.glob(f'{CP}/records/batch-*.json')):
    for c in json.load(open(f))['cards']: staged[c['record']['cardNumber']] = c
R, SRC = {}, {}
for f in sorted(glob.glob(f'{CP}/research/batches/research-batch-*.json')):
    d = json.load(open(f))
    for r in d['records']: R[r['cardNumber']] = r
    for s in d['sources']: SRC[s['id']] = s
tracker = {int(r['cardNumber']): r for r in csv.DictReader(open(f'{CP}/research/research-tracker.csv'))}
gbif = {int(r['card_number']): r for r in csv.DictReader(open(f'{CP}/research-handoff/reference/gbif-results.csv'))}
habprop = {int(r['card_number']): r for r in csv.DictReader(open(f'{CP}/research-handoff/reference/habitat-proposals.csv'))}

# ---- facts read from the app model (read-only) --------------------------------------------------------------------
src_lib = f'{REPO}/src/lib'
compound_ids = set(re.findall(r"^  '?([^':\n]+?)'?: (?:[a-zA-Z]+\(|\{)", open(f'{src_lib}/compounds.ts').read().split('const TABLE')[1].split('export function compoundFor')[0], re.M))
glossary = {t['term'].lower() for t in json.load(open(f'{REPO}/src/data/glossary.json'))['terms']}
glyph_rules = [re.compile(m, re.I) for m in re.findall(r'match: /(.+?)/i', open(f'{src_lib}/pixel-icons.ts').read().split('TRAIT_GLYPH_RULES')[1])]
HABITATS = ['woodland', 'meadow', 'wetland', 'wayside', 'garden']
# claim status -> the WEAKEST evidence standing it supports in trait-evidence.ts's vocabulary. 'clinical' is never produced.
STANDING = {'TRADITIONAL_USE_ONLY': 'traditional', 'PRECLINICAL': 'laboratory'}
STANDING_NOTE = {
    'SUPPORTED': 'Research marks the claim sourced but does not say at what standing; reviewer must rule. NOT mapped to laboratory or clinical.',
    'NOT_FOUND': 'Narrow claim not established by the search. Not proof of absence and not clearance. Remains an unresolved item.',
    'UNSUPPORTED': 'Research found the claim unsupported; reviewer must rule keep / reword / drop. Printed text is untouched.',
    'CONFLICTING': 'Sources conflict; reviewer must rule. Printed text is untouched.',
    'PRECLINICAL': 'Laboratory or cell-line level only; not human evidence. Reviewer to confirm the wording.',
    'TRADITIONAL_USE_ONLY': 'Ethnobotanical record; not evidence of efficacy.',
}
profiles = []; gaps = []; used_sources = collections.defaultdict(set); counts = collections.Counter()
for n in range(57, 142):
    s = staged[n]; rec = s['record']; r = R[n]; back = rec['back']; t = tracker[n]
    traits, parts, preps = [], [], []
    for c in r['claims']:
        row = {'printed': c['item'], 'researchStatus': c['status'], 'proposedStanding': STANDING.get(c['status']),
               'standingNote': STANDING_NOTE[c['status']], 'sourceIds': c.get('sourceIds', []), 'researchNote': c.get('note', '')}
        if c['section'] == 'preparations': preps.append(row)
        elif c['item'] in back['healingTraits']: traits.append(row)
        elif c['item'] in back['usableParts']: parts.append(row)
        else: raise SystemExit(f'#{n}: claim item "{c["item"]}" matches no printed trait/part')
        counts[c['status']] += 1
    got = {x['printed'] for x in traits + parts + preps}
    want = set(back['healingTraits']) | set(back['usableParts']) | set(back['preparations'])
    if got != want: print(f'NOTE #{n}: printed items with no claim row: {sorted(want - got)}')
    comps = [{'printed': c['printed'], 'researchStatus': c['status'], 'sourceIds': c.get('sourceIds', []), 'researchNote': c.get('note', ''),
              'inCompoundsTable': c['printed'].strip().lower() in compound_ids} for c in r['compoundsCheck']]
    fn = r['fieldNotes']; ident = fn.get('identification', [])
    caut = r['cautions']; site = caut.get('siteCaution')
    la = [{'commonName': l['commonName'], 'scientificName': l.get('scientificName'), 'distinguishBy': l['distinguishBy'], 'risk': l.get('risk'),
           'dangerous': l.get('dangerous'), 'sourceIds': l.get('sourceIds', [])} for l in fn.get('lookalikes', [])]
    tx = r['taxonomy']; g = gbif[n]
    base = lambda x: ' '.join(x.split()[:2]) if x else x
    prof = {
        'cardNumber': n, 'id': rec['id'], 'commonName': rec['commonName'], 'scientificName': rec['scientificName'],
        'review': {'releaseStatus': 'BLOCKED_HUMAN_REVIEW', 'humanVerified': False, 'qualifiedBotanicalReview': 'PENDING', 'qualifiedMedicinalSafetyReview': 'PENDING', 'researchConfidence': r['confidence']},
        'layers': {
            '1_printedCard': {'note': 'Verbatim from the staged record verified against the card art. Never rewritten by this import.', 'record': rec,
                              'printedOnArt': s['printed'], 'warningPrintedOnCard': None, 'printedCardIssuesResearchRaised': r.get('printedCardIssues', [])},
            '2_supplementalResearch': {'note': 'Plantdex field data, not printed. Maps to card-field-notes.ts (FieldNotes).', 'identification': ident,
                                       'habitat': fn.get('habitat'), 'habitatClassProposed': fn.get('habitatClass'), 'habitatSecondary': fn.get('habitatSecondary'),
                                       'habitatSourceIds': fn.get('habitatSourceIds', []), 'lookalikes': la, 'lookalikeNote': fn.get('lookalikeNote'), 'sourceIds': fn.get('sourceIds', [])},
            '3_traditionalUse': {'note': 'One row per printed Healing Trait. Renders only under the existing non-claim "Healing Traits" framing.', 'healingTraits': traits, 'usableParts': parts, 'preparations': preps},
            '4_evidenceClassification': {'note': 'Per-claim research status kept as returned; proposedStanding is the weakest supported reading and is null where research does not say. CardEvidence band and summary are NOT assigned: a reviewer owns them.',
                                         'cardEvidenceBand': None, 'cardEvidenceSummary': None, 'compounds': comps,
                                         'statusCounts': dict(collections.Counter(x['researchStatus'] for x in traits + parts + preps))},
            '5_editorialSafetyCaution': {'note': 'Editorial, NOT printed on the card. Target is SITE_CAUTIONS[cardNumber] after review, never herb.warning.',
                                         'proposedSiteCaution': site, 'state': 'PROPOSED' if site else 'MISSING', 'kinds': caut.get('kinds', []), 'rationale': caut.get('rationale'),
                                         'sourceIds': caut.get('sourceIds', []), 'genericLineJustified': caut.get('genericLineJustified', False),
                                         'ifMissing': None if site else 'No species-specific caution was proposed. Absence is not a safety assurance and no placeholder line is substituted.'},
            '6_taxonomy': {'printed': rec['scientificName'], 'research': tx, 'gbif': {k: g[k] for k in ('match_type', 'rank', 'status', 'accepted_name', 'gbif_id', 'ga_class')},
                           'differsFromPrintedName': base(tx.get('acceptedName')) != rec['scientificName'], 'collectionId': None,
                           'note': 'Printed name preserved. No scanner eligibility, accepted group or discovery is changed by this record.'},
            '7_unresolved': {'openQuestions': r['openQuestions'], 'notFoundItems': [x['printed'] for x in traits + parts + preps if x['researchStatus'] == 'NOT_FOUND'] + [c['printed'] for c in comps if c['researchStatus'] == 'NOT_FOUND'],
                             'conflicting': [x['printed'] for x in traits + parts + preps if x['researchStatus'] in ('CONFLICTING', 'UNSUPPORTED')]},
        },
        'sourceIdsUsed': sorted({i for lay in (traits, parts, preps, comps) for x in lay for i in x['sourceIds']} | set(fn.get('sourceIds', [])) | set(fn.get('habitatSourceIds', [])) | set(caut.get('sourceIds', [])) | set(tx.get('sourceIds', []))),
        'mapping': {'FieldNotes': 'layers.2_supplementalResearch', 'SITE_CAUTIONS': 'layers.5_editorialSafetyCaution.proposedSiteCaution', 'TraitEvidence': 'layers.4/3 rows with proposedStanding',
                    'CARD_SOURCES': 'sourceIdsUsed -> sources-candidates.json (verified:false; resolveRefs() will not render them)', 'habitat.ts': 'habitatClassProposed (owner sign-off)', 'herb.warning': 'NOT USED (printed-on-card only)'},
    }
    # explicit gaps
    g_ = []
    if not site: g_.append('siteCaution:MISSING (no species-specific caution proposed)')
    if len(ident) < 3: g_.append(f'identification:{len(ident)} features (<3)')
    if not fn.get('habitat'): g_.append('habitat:MISSING (no prose)')
    if not fn.get('habitatClass'): g_.append('habitatClass:MISSING')
    elif fn['habitatClass'] not in HABITATS: g_.append('habitatClass:not in HABITATS')
    if not la: g_.append('lookalikes:none sourced')
    nf = prof['layers']['7_unresolved']['notFoundItems']
    if nf: g_.append(f'notFound:{len(nf)}')
    nocomp = [c['printed'] for c in comps if not c['inCompoundsTable']]
    if nocomp: g_.append(f'compoundsNotInTable:{len(nocomp)}')
    noglyph = [x['printed'] for x in traits if not any(rx.search(x['printed']) for rx in glyph_rules)]
    if noglyph: g_.append(f'traitsWithoutGlyph:{len(noglyph)}')
    prof['gaps'] = g_; profiles.append(prof)
    gaps.append({'card': n, 'id': rec['id'], 'gaps': ' | '.join(g_)})
    for i in prof['sourceIdsUsed']: used_sources[i].add(n)
KIND = {'government': 'web', 'university': 'web', 'flora': 'web', 'other': 'web', 'monograph': 'book', 'book': 'book', 'journal': 'journal', 'database': 'database'}
cands = []
for sid, sv in sorted(SRC.items()):
    cands.append({'id': sid, 'kind': KIND.get(sv['kind'], 'web'), 'researchKind': sv['kind'], 'title': sv['title'], 'organization': sv.get('organization'), 'url': sv.get('url'),
                  'accessed': sv.get('accessed'), 'verified': False, 'openedByResearcher': sv.get('opened'), 'usedByCards': sorted(used_sources.get(sid, [])),
                  'note': 'Candidate only. verified stays false until a human confirms it supports what it is cited for.'})
json.dump({'stage': 'STAGING ONLY - not src/data; nothing activated', 'count': len(profiles), 'profiles': profiles}, open(f'{OUT}/profiles-85.json', 'w'), indent=1, ensure_ascii=False)
json.dump({'stage': 'STAGING ONLY - not src/data/sources.json', 'count': len(cands), 'sources': cands}, open(f'{OUT}/sources-candidates.json', 'w'), indent=1, ensure_ascii=False)
with open(f'{OUT}/profile-gaps.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, ['card', 'id', 'gaps']); w.writeheader(); w.writerows(gaps)
unused = [s for s in SRC if s not in used_sources]
print(len(profiles), 'profiles;', len(cands), 'source candidates;', len(unused), 'declared-but-unreferenced sources'); print(dict(counts))
print('compound table ids parsed:', len(compound_ids), '| glossary terms:', len(glossary))
