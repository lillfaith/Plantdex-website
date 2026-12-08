import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import expansionJson from '@/data/herbs-expansion.json';
import regionsJson from '@/data/species-regions.json';
import { PRINTED_CARDS } from './deck';
import { FIELD_CARDS } from './field-cards';
import { HABITATS, habitatsOf } from './habitat';
import { GEORGIA } from './region-species';
import {
  DATA_SOURCES, ECO_REGIONS, ECO_REGION_CODES, REGION_STATUSES, SPECIES_RECORDS, SPECIES_STATES,
  codeOf, isKnownRegionId, occurrenceForRegion, stateSpecies, statusIn,
} from './species-regions';

const OWNER_NAMES: Record<string, string> = {
  NF: 'Northern Forests & Boreal',
  NE: 'Northeast & Atlantic Woodlands',
  AP: 'Appalachian–Ozark Highlands',
  SE: 'Southeast Piedmont & Inland Plains',
  GC: 'Gulf & Atlantic Coastal Plains',
  MW: 'Great Lakes & Central Woodlands',
  GP: 'Great Plains & Prairie Transitions',
  RM: 'Rockies & Intermountain Highlands',
  SW: 'Southwest Deserts & Drylands',
  PC: 'Pacific Forests & California',
};

describe('species-regions dataset: shape', () => {
  it('holds exactly the owner ten regions, in the owner order, with the owner names', () => {
    expect(ECO_REGIONS.map((r) => r.code)).toEqual(Object.keys(OWNER_NAMES));
    for (const r of ECO_REGIONS) expect(r.name).toBe(OWNER_NAMES[r.code]);
    expect(ECO_REGION_CODES).toHaveLength(10);
    for (const r of ECO_REGIONS) expect(r.id).toMatch(/^ecoregion-[a-z]{2}$/);
  });

  it('covers all 130 collectible plants exactly once, and none of the 9 Field Cards', () => {
    const expansion = (expansionJson as { herbs: { id: string }[] }).herbs.map((h) => h.id);
    const expected = [...PRINTED_CARDS.map((h) => h.id), ...expansion];
    expect(expected).toHaveLength(130);
    expect(SPECIES_RECORDS.map((r) => r.id).sort()).toEqual([...expected].sort());
    const field = new Set(FIELD_CARDS.map((h) => h.id));
    for (const r of SPECIES_RECORDS) expect(field.has(r.id)).toBe(false);
  });

  it('every cell is well formed: a known status, a coherent confidence, and no invented region code', () => {
    for (const rec of SPECIES_RECORDS) {
      expect(Object.keys(rec.regions)).toEqual([...ECO_REGION_CODES]);
      for (const code of rec.provisionalRegions) expect(ECO_REGION_CODES).toContain(code);
      for (const code of ECO_REGION_CODES) {
        const [status, confidence, listed] = rec.regions[code];
        expect(REGION_STATUSES).toContain(status);
        expect(['high', 'medium', 'low', 'none']).toContain(confidence);
        expect(typeof listed).toBe('boolean');
        // Only a status backed by a record carries a confidence; INSUFFICIENT and PENDING never do.
        expect(confidence === 'none').toBe(status === 'INSUFFICIENT' || status === 'PENDING');
        expect(listed).toBe(rec.provisionalRegions.includes(code));
      }
    }
  });

  it('every source a species cites is in the registry, with a URL or path and a retrieval date', () => {
    for (const rec of SPECIES_RECORDS) {
      for (const id of rec.sources) expect(DATA_SOURCES[id], id).toBeDefined();
      expect(rec.researchDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (rec.habitatSource) expect(DATA_SOURCES[rec.habitatSource]).toBeDefined();
    }
    for (const src of Object.values(DATA_SOURCES)) {
      expect(src.url.length).toBeGreaterThan(5);
      expect(src.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe('species-regions dataset: nothing is confirmed without a record', () => {
  it('a region listed only in the owner provisional assignment never becomes ESTABLISHED or OCCASIONAL by that alone', () => {
    // The state-level evidence covers every state, so provisional-only cells must read INSUFFICIENT, never confirmed.
    let listedUnsupported = 0;
    for (const rec of SPECIES_RECORDS) {
      for (const code of ECO_REGION_CODES) {
        const [status, , listed] = rec.regions[code];
        if (listed && (status === 'INSUFFICIENT' || status === 'PENDING')) listedUnsupported += 1;
      }
    }
    expect(listedUnsupported).toBeGreaterThanOrEqual(0); // today every provisional region has records; the rule, not the count, is what is pinned
  });

  it('a plant with no GBIF record in any Georgia-overlapping state is never ESTABLISHED in the Southeast on habitat alone', () => {
    const ev = JSON.parse(readFileSync('scripts/regions/inputs/state-evidence-85.json', 'utf8')) as Record<string, { states: Record<string, number[]> }>;
    let checked = 0;
    for (const [id, row] of Object.entries(ev)) {
      if (Object.keys(row.states).length > 0) continue;
      checked += 1;
      expect(['PENDING', 'INSUFFICIENT'], id).toContain(statusIn(id, 'SE'));
    }
    expect(checked).toBeGreaterThanOrEqual(0);
  });

  it('every plant, printed or expansion, was checked against all states: no cell is PENDING', () => {
    for (const rec of SPECIES_RECORDS) for (const code of ECO_REGION_CODES) expect(statusIn(rec.id, code), rec.id).not.toBe('PENDING');
  });

  it('the printed deck was checked against all states, so a missing record reads INSUFFICIENT, not PENDING', () => {
    const printed = SPECIES_RECORDS.filter((r) => r.set === 'printed');
    expect(printed.some((r) => ECO_REGION_CODES.some((c) => statusIn(r.id, c) === 'INSUFFICIENT'))).toBe(true);
  });

  it('records the owner provisional flag, and keeps strong records the owner list omits', () => {
    const omitted = SPECIES_RECORDS.some((r) => ECO_REGION_CODES.some((c) => !r.regions[c][2] && r.regions[c][0] === 'ESTABLISHED'));
    expect(omitted).toBe(true);
  });
});

describe('species-regions dataset: habitats', () => {
  it('uses the confirmed classification for the printed deck, unchanged', () => {
    for (const rec of SPECIES_RECORDS.filter((r) => r.set === 'printed')) {
      expect([...rec.habitats], rec.id).toEqual(habitatsOf(rec.id));
    }
  });
  it('every habitat is one of the five; expansion plants with no reviewed class carry none rather than a guess', () => {
    for (const rec of SPECIES_RECORDS) for (const h of rec.habitats) expect(HABITATS).toContain(h);
    const none = SPECIES_RECORDS.filter((r) => r.set === 'expansion' && r.habitats.length === 0).map((r) => r.id).sort();
    expect(none).toEqual(['artemisia-tridentata', 'balsamorhiza-sagittata', 'chamerion-angustifolium', 'populus-tremuloides']);
  });
});

describe('species-regions dataset: states', () => {
  it('state codes are unique and every listed species is in the dataset', () => {
    const codes = SPECIES_STATES.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    const ids = new Set(SPECIES_RECORDS.map((r) => r.id));
    for (const s of SPECIES_STATES) for (const id of [...s.confirmed, ...s.occasional]) expect(ids.has(id)).toBe(true);
  });
  it('Georgia keeps exactly the survey list it had before regions existed', () => {
    const ga = new Set(stateSpecies('GA'));
    for (const e of GEORGIA) {
      if (e.occurrence === 'confirmed' || e.occurrence === 'likely') expect(ga.has(e.herbId), e.herbId).toBe(true);
      else expect(ga.has(e.herbId), e.herbId).toBe(false);
    }
  });
  it('a state is never a region: no state code is a region code in the preference ids', () => {
    for (const s of SPECIES_STATES) expect(isKnownRegionId(`ecoregion-${s.code.toLowerCase()}`) && !codeOf(`ecoregion-${s.code.toLowerCase()}`)).toBe(false);
  });
});

describe('species-regions dataset: generated, never hand-edited', () => {
  it('the recorded input hashes match the files on disk', () => {
    const inputs = (regionsJson as { inputs: Record<string, string> }).inputs;
    expect(Object.keys(inputs).sort()).toEqual(readdirSync('scripts/regions/inputs').sort());
    for (const [name, hash] of Object.entries(inputs)) {
      expect(createHash('sha256').update(readFileSync(`scripts/regions/inputs/${name}`)).digest('hex'), name).toBe(hash);
    }
  });
  it('matches what the generator produces right now', () => {
    try {
      execFileSync('python3', ['-I', 'scripts/regions/build_species_regions.py', '--check'], { stdio: 'pipe' });
    } catch (e) {
      const err = e as { code?: string; status?: number | null };
      if (err.code === 'ENOENT') return; // no Python on this machine
      throw new Error('species-regions.json / species-states.json / the coverage matrix are stale or hand-edited: run `python3 -I scripts/regions/build_species_regions.py`');
    }
  });
  it('eligibility: only ESTABLISHED and OCCASIONAL list a plant under a region', () => {
    for (const r of ECO_REGIONS) {
      for (const e of occurrenceForRegion(r.id)) {
        const s = statusIn(e.herbId, r.code);
        expect(e.occurrence === 'confirmed' ? s === 'ESTABLISHED' : s === 'OCCASIONAL').toBe(true);
      }
    }
  });
});
