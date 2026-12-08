#!/usr/bin/env python3
"""Read-only: GBIF record counts by US state for the 85 expansion species. Runs in GitHub Actions (api.gbif.org is
blocked from the editing sandbox). Queries one public keyless API; no secret, no database. Output: JSON
{id: {states: {State: [specimens, observations]}, key, status}} with the same counting basis as the printed-deck evidence
(PRESERVED_SPECIMEN and HUMAN_OBSERVATION, hasCoordinate, no geospatial issue, country US). Strong = >=5 specimens or >=100 observations."""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path
REPO = Path(__file__).resolve().parent.parent.parent
API = 'https://api.gbif.org/v1/'
UA = 'plantdex-region-evidence (https://github.com/lillfaith/Plantdex-website)'
def get(path, **p):
    url = API + path + '?' + urllib.parse.urlencode(p, doseq=True)
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=120) as r:
                return json.load(r)
        except Exception:
            if i == 3: raise
            time.sleep(2 * (i + 1))
def main():
    names = json.load(open(REPO / 'scripts/regions/inputs/gadm-us-level1-names.json'))
    herbs = json.load(open(REPO / 'src/data/herbs-expansion.json'))['herbs']
    out = {}
    for h in herbs:
        m = get('species/match', name=h['scientificName'], kingdom='Plantae')
        key = m.get('speciesKey') or m.get('usageKey')
        row = {'key': key, 'status': m.get('status'), 'matched': m.get('scientificName'), 'states': {}}
        for i, basis in enumerate(('PRESERVED_SPECIMEN', 'HUMAN_OBSERVATION')):
            r = get('occurrence/search', taxonKey=key, basisOfRecord=basis, country='US', hasCoordinate='true',
                    hasGeospatialIssue='false', facet='gadmLevel1Gid', facetLimit=100, limit=0)
            for f in (r.get('facets') or [{}])[0].get('counts', []):
                st = names.get(f['name'])
                if st: row['states'].setdefault(st, [0, 0])[i] = f['count']
        out[h['id']] = row
        print(h['id'], len(row['states']), file=sys.stderr, flush=True)
    json.dump(out, sys.stdout, indent=1, sort_keys=True)
main()
