import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { selectedRegions } from './region-preference';
import {
  EVERYWHERE, chooseEverywhere, isEverywhere, migrateLegacyRegion, parseSelection, selectionLabel,
  selectionToPreference, serializeSelection, setState, toggleRegion,
} from './region-selection';
import { codeOf, statesForRegions } from './species-regions';

describe('region selection', () => {
  it('multi-selects regions in order, and toggling twice returns to where it started', () => {
    let s = toggleRegion(EVERYWHERE, 'SE');
    s = toggleRegion(s, 'NE');
    expect(s.regions).toEqual(['SE', 'NE']);
    s = toggleRegion(s, 'SE');
    expect(s.regions).toEqual(['NE']);
    expect(isEverywhere(toggleRegion(s, 'NE'))).toBe(true);
  });

  it('can hold all ten regions (the preference cap of one home + nine extras allows it)', () => {
    let s = EVERYWHERE;
    for (const c of ['NF', 'NE', 'AP', 'SE', 'GC', 'MW', 'GP', 'RM', 'SW', 'PC'] as const) s = toggleRegion(s, c);
    expect(selectedRegions(selectionToPreference(s))).toHaveLength(10);
  });

  it('the state filter is optional, independent of the regions, and is dropped when the regions leave it', () => {
    let s = setState(toggleRegion(EVERYWHERE, 'SE'), 'GA');
    expect(s).toEqual({ regions: ['SE'], state: 'GA' });
    s = toggleRegion(s, 'GC');
    expect(s.state).toBe('GA');
    s = toggleRegion(toggleRegion(s, 'SE'), 'GC');
    expect(s).toEqual({ regions: [], state: 'GA' }); // Everywhere + a state is allowed
    s = toggleRegion(setState(EVERYWHERE, 'GA'), 'PC');
    expect(s.state).toBeNull(); // Georgia lies in no part of the Pacific region
    expect(setState(EVERYWHERE, 'XX')).toBe(EVERYWHERE);
  });

  it('Everywhere clears regions and state, and is idempotent', () => {
    const s = setState(toggleRegion(EVERYWHERE, 'SE'), 'GA');
    expect(isEverywhere(chooseEverywhere(s))).toBe(true);
    expect(chooseEverywhere(EVERYWHERE)).toBe(EVERYWHERE);
  });

  it('migrates the legacy Georgia choice to its regions plus the state, and nothing else', () => {
    const m = migrateLegacyRegion('us-ga');
    expect(m).toEqual({ regions: ['SE', 'GC'], state: 'GA' });
    expect(migrateLegacyRegion('us')).toBeNull();
    expect(migrateLegacyRegion(null)).toBeNull();
    // Every migrated region is one Georgia really lies in, and GA is offered under them.
    for (const c of m!.regions) expect(statesForRegions([c]).some((st) => st.code === 'GA')).toBe(true);
  });

  it('REBUILDS on read: unknown keys, codes and states are dropped, and nothing can carry a coordinate', () => {
    expect(parseSelection({ regions: ['SE', 'ZZ', 'SE', 7], state: 'GA', lat: 33.7, lng: -84.3, extra: 'x' })).toEqual({ regions: ['SE'], state: 'GA' });
    expect(parseSelection({ regions: ['SE'], state: 'Atlantis' })).toEqual({ regions: ['SE'], state: null });
    expect(parseSelection('nope')).toBeNull();
    expect(parseSelection({ state: 'GA' })).toBeNull();
    expect(Object.keys(JSON.parse(serializeSelection({ regions: ['SE'], state: 'GA' }))).sort()).toEqual(['regions', 'state']);
  });

  it('the preference it hands the view-model uses owner region ids only', () => {
    const pref = selectionToPreference({ regions: ['NE', 'SW'], state: null });
    expect(selectedRegions(pref).map(codeOf)).toEqual(['NE', 'SW']);
  });

  it('labels it in words', () => {
    expect(selectionLabel(EVERYWHERE)).toBe('Everywhere');
    expect(selectionLabel({ regions: ['SE'], state: null })).toBe('Southeast Piedmont & Inland Plains');
    expect(selectionLabel({ regions: ['SE', 'GC'], state: 'GA' })).toBe('Southeast Piedmont & Inland Plains + Gulf & Atlantic Coastal Plains, Georgia');
    expect(selectionLabel({ regions: ['SE', 'GC', 'NE'], state: null })).toBe('3 regions');
  });

  it('the pure module and the store read no location, clock or detector', () => {
    for (const file of ['src/lib/region-selection.ts', 'src/lib/region-selection-store.ts']) {
      const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      expect(src, file).not.toMatch(/geolocation|navigator\.|Date\.now|new Date|Math\.random|fetch\(/);
    }
  });
});

describe('stored selection', () => {
  it('derives from the stored blob, else the migrated legacy Georgia choice, else Everywhere', async () => {
    const { selectionFromStored } = await import('./region-selection-store');
    expect(selectionFromStored(null, null)).toEqual({ regions: [], state: null });
    expect(selectionFromStored(null, 'us-ga')).toEqual({ regions: ['SE', 'GC'], state: 'GA' });
    expect(selectionFromStored('{"regions":["PC"],"state":null}', 'us-ga')).toEqual({ regions: ['PC'], state: null });
    // Choosing Everywhere is stored, so the legacy key can never bring Georgia back.
    expect(selectionFromStored('{"regions":[],"state":null}', 'us-ga')).toEqual({ regions: [], state: null });
    expect(selectionFromStored('not json', null)).toEqual({ regions: [], state: null });
  });
});
