import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * THE EXPANSION ACTIVATION GATE (cards #57-141). AUTOMATED.
 *
 * Default build: byte-identical in behaviour to rc/v1 (the 45 + 9 cards). 'test' build: the
 * 85 draft cards are present, never scan-matchable where taxonomy is on hold, and never leak
 * into a default bundle or public/.
 */
const root = join(import.meta.dirname, '..', '..');

/** CATALOGUE of rc/v1 (d2c6f247), pinned: Collection 01 in card order, then the nine Field Cards. */
const BASELINE_PRINTED = JSON.parse(
  readFileSync(join(root, 'src', 'data', 'herbs.json'), 'utf8'),
).herbs.map((h: { id: string }) => h.id) as string[];
const BASELINE_COUNT = 54;

const draft = JSON.parse(readFileSync(join(root, 'src', 'data', 'herbs-expansion.json'), 'utf8')) as {
  herbs: { id: string; cardNumber: number; scientificName: string }[];
};

async function load(mode: 'off' | 'test' | 'active') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_EXPANSION', mode);
  return {
    expansion: await import('./expansion'),
    catalogue: await import('./catalogue'),
    deck: await import('./deck'),
    collection: await import('./collection'),
    match: await import('./plant-match'),
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('default build (gate closed)', () => {
  it('has a CATALOGUE equal to today: 45 printed cards then the 9 Field Cards, nothing else', async () => {
    const { catalogue, expansion } = await load('off');
    expect(expansion.EXPANSION_MODE).toBe('off');
    expect(catalogue.CATALOGUE.length).toBe(BASELINE_COUNT);
    expect(catalogue.CATALOGUE.slice(0, 45).map((h) => h.id)).toEqual(BASELINE_PRINTED);
    expect(catalogue.CATALOGUE.slice(45).every((h) => h.collectionId === 'field-cards')).toBe(true);
    expect(expansion.EXPANSION_CARDS).toHaveLength(0);
  });
  it('treats an unset or unrecognised value as off', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_EXPANSION', 'on');
    expect((await import('./expansion')).EXPANSION_MODE).toBe('off');
  });
  it('has the same collectibles as the printed deck, and no draft collection', async () => {
    const { deck, collection } = await load('off');
    expect(deck.COLLECTIBLE_CARDS.map((h) => h.id)).toEqual(deck.PRINTED_CARDS.map((h) => h.id));
    expect(collection.COLLECTIONS.map((c) => c.id)).toEqual(['collection-01', 'field-cards']);
    expect(collection.getCollection('collection-02-draft')).toBeUndefined();
  });
  it('ships an EMPTY reviewed activation list', () => {
    const active = JSON.parse(readFileSync(join(root, 'src', 'data', 'active-expansion.json'), 'utf8'));
    expect(active.ids).toEqual([]);
    expect(active.herbs).toEqual([]);
  });
  it('does not resolve any expansion species in the matcher', async () => {
    const { match } = await load('off');
    for (const name of ['Rumex crispus', 'Plantago lanceolata', 'Trifolium repens', 'Echinacea angustifolia', 'Cornus florida']) {
      expect(match.matchScientificName(name).confirmable, name).toBe(false);
    }
  });
});

describe('the draft art and data cannot reach a public build', () => {
  it('keeps every draft card image out of public/', () => {
    for (const h of draft.herbs) {
      for (const sub of ['', 'thumb/', 'back/', 'chip/', 'sprite/']) {
        expect(existsSync(join(root, 'public', 'cards', `${sub}${h.id}.webp`)), `${sub}${h.id}`).toBe(false);
      }
    }
  });
  it('is reachable from source only behind a literal build-time condition set to off by next.config', () => {
    const src = readFileSync(join(root, 'src', 'lib', 'expansion.ts'), 'utf8');
    const gate = "process.env.NEXT_PUBLIC_EXPANSION === 'test' || process.env.NEXT_PUBLIC_EXPANSION === 'active' ?";
    expect(src).toContain(`${gate} (require('../data/herbs-expansion.json')`);
    expect(src).toContain(`${gate} (require('../data/expansion-approved.json')`);
    expect(src.match(/herbs-expansion\.json/g)).toHaveLength(1); // the single require
    expect(src.match(/require\('\.\.\/data\/expansion-approved\.json'\)/g)).toHaveLength(1);
    const cfg = readFileSync(join(root, 'next.config.ts'), 'utf8');
    expect(cfg).toMatch(/NEXT_PUBLIC_EXPANSION:\s*process\.env\.NEXT_PUBLIC_EXPANSION === 'test' \|\| process\.env\.NEXT_PUBLIC_EXPANSION === 'active'\s*\?\s*process\.env\.NEXT_PUBLIC_EXPANSION\s*:\s*'off'/);
  });
  it('is imported by nothing but expansion.ts', () => {
    const out = execSync(`grep -rlnE "herbs-expansion|expansion-approved" src --include=*.ts --include=*.tsx || true`, { cwd: root, encoding: 'utf8' });
    expect(out.split('\n').filter(Boolean).filter((f) => !f.includes('.test.') && f !== 'src/lib/expansion.ts')).toEqual([]);
  });
});

describe("'test' build (gate open, private owner evaluation)", () => {
  it('adds exactly the 85 draft cards, in a digital not-printed collection', async () => {
    const { catalogue, expansion, collection, deck } = await load('test');
    expect(expansion.EXPANSION_CARDS).toHaveLength(85);
    expect(catalogue.CATALOGUE).toHaveLength(BASELINE_COUNT + 85);
    expect(deck.PRINTED_CARDS).toHaveLength(45); // the physical deck is untouched
    expect(deck.COLLECTIBLE_CARDS).toHaveLength(130);
    const c = collection.getCollection('collection-02-draft')!;
    expect(c.medium).toBe('digital');
    expect(c.physical.status).toBe('not-printed');
    expect(collection.COLLECTION_01.physical.status).toBe('in-print');
    expect(collection.PRINTED_COLLECTIONS.map((x) => x.id)).toEqual(['collection-01']);
    for (const h of expansion.EXPANSION_CARDS) {
      expect(h.collectionId).toBe('collection-02-draft');
      expect((h as { kind?: string }).kind).toBe('collectible');
      expect(h.cardNumber).toBeGreaterThanOrEqual(57);
    }
  });
  it('never resolves the two matcher-hold cards (#123, #124) from a scan, but they remain in the catalogue', async () => {
    const { expansion, match, catalogue } = await load('test');
    expect(expansion.TAXONOMY_HOLD_IDS).toEqual(['balsamorhiza-sagittata', 'chamerion-angustifolium']);
    for (const id of expansion.TAXONOMY_HOLD_IDS) {
      const herb = catalogue.getCatalogueEntry(id)!;
      expect(herb, id).toBeDefined();
      const m = match.matchScientificName(herb.scientificName);
      expect(m.herbId, id).not.toBe(id);
      expect(m.confirmable, id).toBe(false);
    }
  });
  it('resolves ordinary expansion species exactly to their own card', async () => {
    const { match } = await load('test');
    const m = match.matchScientificName('Cornus florida');
    expect(m.confirmable).toBe(true);
    expect(m.herbId).toBe('cornus-florida');
  });
  it.each([
    ['Rumex crispus', 'rumex-crispus', ['rumex-obtusifolius', 'rumex-acetosella']],
    ['Plantago lanceolata', 'plantago-lanceolata', ['plantago-major']],
    ['Trifolium repens', 'trifolium-repens', ['trifolium-pratense']],
    ['Echinacea angustifolia', 'echinacea-angustifolia', ['echinacea-purpurea']],
  ])('shared genus: %s matches only its own card', async (name, own, others) => {
    const { match } = await load('test');
    const m = match.matchScientificName(name);
    expect(m.herbId).toBe(own);
    for (const o of others) {
      expect(m.herbId).not.toBe(o);
      // and the sibling's own name still resolves to the sibling
      const sib = match.matchScientificName(o.replace('-', ' ')[0]!.toUpperCase() + o.replace('-', ' ').slice(1));
      expect(sib.herbId).toBe(o);
    }
  });
  it('leaves Goldenrod as the single pendingCuration card', async () => {
    const { match } = await load('test');
    const on = match.matchScientificName('Solidago altissima');
    const { match: off } = await load('off');
    const before = off.matchScientificName('Solidago altissima');
    expect({ k: on.kind, e: on.eligibility, h: on.herbId }).toEqual({ k: before.kind, e: before.eligibility, h: before.herbId });
  });
});

describe("placeholder companion in a 'test' build", () => {
  it('has no sprite for any expansion card yet, so each is placeholder-pending, never silently absent', async () => {
    const { expansion } = await load('test');
    const { companionAvailable } = await import('./plant-sprites');
    for (const h of expansion.EXPANSION_CARDS) expect(companionAvailable(h.id), h.id).toBe(false);
  });
  it('keeps avatar and sidekick off species without a companion', async () => {
    await load('test');
    const { resolveProfile } = await import('./player-profile');
    const state = { version: 1, discoveries: { 'cornus-florida': '2026-01-01T00:00:00.000Z' }, learned: {}, mastered: {}, research: {}, achievements: {} };
    const stored = { ...(await import('./player-profile')).emptyProfile(), avatarHerbId: 'cornus-florida', sidekickHerbId: 'cornus-florida', featuredHerbId: 'cornus-florida' };
    const r = resolveProfile(stored as never, state as never);
    expect(r.avatarHerbId).toBeNull();
    expect(r.sidekickHerbId).toBeNull();
    expect(r.featuredHerbId).toBe('cornus-florida'); // a card may be featured; it needs no sprite
  });
});

describe('discovery and learning rules for expansion collectibles', () => {
  it('has no two-tap or reveal route to a discovery: the card page only points at the scanner', () => {
    for (const f of ['components/herbdex/DiscoverPanel.tsx', 'components/herbdex/LockedHerb.tsx']) {
      const src = readFileSync(join(root, 'src', f), 'utf8');
      expect(src, f).not.toMatch(/\bdiscover\(|applyDiscovery|useHerbdex\(\)\s*\.discover|recordDiscovery/);
    }
    const reveals = readFileSync(join(root, 'src', 'lib', 'reveals.ts'), 'utf8');
    expect(reveals).not.toMatch(/herbdex-reducer|applyDiscovery/);
  });
  it('learning and mastery follow the same rules: tracked only while the card is active', async () => {
    const off = await load('off');
    void off;
    const m0 = await import('./mastery');
    expect(m0.tracksMastery('cornus-florida')).toBe(false);
    await load('test');
    const m1 = await import('./mastery');
    expect(m1.tracksMastery('cornus-florida')).toBe(true);
    expect(m1.tracksMastery('echinacea-purpurea')).toBe(false); // a Field Card is a different kind
  });
  it('discovery is recorded for an expansion card by the same idempotent reducer, paying its card XP once', async () => {
    await load('test');
    const { applyDiscovery } = await import('./herbdex-reducer');
    const { emptyState } = await import('./herbdex-state');
    const first = applyDiscovery(emptyState(), 'cornus-florida');
    expect(first.result.awarded).toBe(true);
    const again = applyDiscovery(first.state, 'cornus-florida');
    expect(again.state).toBe(first.state);
    expect(again.result.awarded).toBe(false);
  });
});

describe("'active' build (owner-approved cards, TEST backend build)", () => {
  const approved = JSON.parse(readFileSync(join(root, 'src', 'data', 'expansion-approved.json'), 'utf8')) as {
    ids: string[];
    held: Record<string, string>;
    matcherHold: string[];
    synonyms: Record<string, { herbId: string; source: string }>;
  };
  const HELD = ['eriogonum-fasciculatum', 'amelanchier-canadensis', 'artemisia-frigida', 'balsamorhiza-sagittata', 'chamerion-angustifolium'];

  it('approves 80 cards and holds exactly five, each with a stated reason', () => {
    expect(approved.ids).toHaveLength(80);
    expect(Object.keys(approved.held).sort()).toEqual([...HELD].sort());
    for (const reason of Object.values(approved.held)) expect(reason.length).toBeGreaterThan(20);
    expect(approved.ids.filter((id) => HELD.includes(id))).toEqual([]);
    expect(new Set([...approved.ids, ...HELD]).size).toBe(85);
  });
  it('includes the approved cards only, with no draft banner state, and leaves the physical deck at 45', async () => {
    const { expansion, catalogue, deck, collection } = await load('active');
    expect(expansion.EXPANSION_MODE).toBe('active');
    expect(expansion.EXPANSION_CARDS.map((h) => h.id)).toEqual(
      draft.herbs.filter((h) => approved.ids.includes(h.id)).sort((a, b) => a.cardNumber - b.cardNumber).map((h) => h.id),
    );
    for (const id of HELD) expect(catalogue.getCatalogueEntry(id), id).toBeUndefined();
    for (const h of expansion.EXPANSION_CARDS) expect(expansion.isDraftCard(h.id), h.id).toBe(false);
    expect(deck.PRINTED_CARDS).toHaveLength(45);
    expect(deck.COLLECTIBLE_CARDS).toHaveLength(125);
    expect(collection.getCollection('collection-02-draft')!.name).toBe('Expansion');
    expect(collection.PRINTED_COLLECTIONS.map((x) => x.id)).toEqual(['collection-01']);
  });
  it('keeps the draft banner for held/unapproved cards in the review (test) build only', async () => {
    const { expansion } = await load('test');
    for (const id of HELD) expect(expansion.isDraftCard(id), id).toBe(true);
    expect(expansion.isDraftCard('cornus-florida')).toBe(false);
  });
  it.each([
    ['Mahonia aquifolium', 'mahonia-aquifolium', 'exact'],
    ['Berberis aquifolium Pursh', 'mahonia-aquifolium', 'synonym'],
    ['Prosopis glandulosa', 'prosopis-glandulosa', 'exact'],
    ['Neltuma glandulosa (Torr.) Britton & Rose', 'prosopis-glandulosa', 'synonym'],
    ['Hibiscus moscheutos', 'hibiscus-moscheutos', 'exact'],
    ['Muenchhusia moscheutos', 'hibiscus-moscheutos', 'synonym'],
    ['Cornus florida', 'cornus-florida', 'exact'],
  ])('resolves %s to its own card (%s)', async (name, id, basis) => {
    const { match } = await load('active');
    const m = match.matchScientificName(name);
    expect(m.confirmable).toBe(true);
    expect(m.herbId).toBe(id);
    expect(m.eligibility).toBe(basis);
  });
  it('is species scope only: a sibling of a resolved species never reaches the card', async () => {
    const { match } = await load('active');
    for (const name of ['Berberis thunbergii', 'Berberis vulgaris', 'Prosopis juliflora', 'Neltuma velutina', 'Hibiscus syriacus', 'Hibiscus', 'Mahonia']) {
      const m = match.matchScientificName(name);
      expect(m.confirmable && ['mahonia-aquifolium', 'prosopis-glandulosa', 'hibiscus-moscheutos'].includes(m.herbId ?? ''), name).toBe(false);
    }
  });
  it('never resolves the held taxa from a scan', async () => {
    const { match } = await load('active');
    for (const name of ['Balsamorhiza sagittata', 'Wyethia sagittata', 'Chamerion angustifolium', 'Epilobium angustifolium', 'Chamaenerion angustifolium', 'Eriogonum fasciculatum', 'Amelanchier canadensis', 'Artemisia frigida']) {
      expect(match.matchScientificName(name).confirmable, name).toBe(false);
    }
  });
  it('a default build resolves none of the expansion synonyms either', async () => {
    const { match } = await load('off');
    for (const name of ['Berberis aquifolium', 'Neltuma glandulosa', 'Muenchhusia moscheutos', 'Mahonia aquifolium']) {
      expect(match.matchScientificName(name).confirmable, name).toBe(false);
    }
  });
});
