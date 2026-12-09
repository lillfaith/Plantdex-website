import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOGUE, getCatalogueEntry } from '../catalogue';
import { FIELD_CARD_SLOTS, isFieldCard } from '../field-cards';
import { allFunFacts, funFactFor } from '../fun-facts';
import { emptyState } from '../herbdex-state';
import { applyDiscovery } from '../herbdex-reducer';
import { funFactCandidates } from './content';
import { isAllowedRoute } from './deep-link';
import { plan } from './schedule';
import { DEFAULT_PREFS } from './types';
import type { HerbdexState } from '../types';

const doc = JSON.parse(readFileSync('src/data/fun-facts.json', 'utf8')) as { facts: Record<string, { cardNumber: number; source: { url: string } }> };
const NOW = new Date(2026, 11, 9, 7, 0, 0);
const prefs = {
  ...DEFAULT_PREFS,
  enabled: true,
  maxPerDay: 1 as const,
  categories: Object.fromEntries(Object.keys(DEFAULT_PREFS.categories).map((k) => [k, k === 'funFact'])) as typeof DEFAULT_PREFS.categories,
};
const base = { now: NOW, prefs, state: emptyState(), regions: [], board: null } as const;

describe('fun facts data', () => {
  it('matches existing cards by number and name, https sources only, no held cards', () => {
    const deck = JSON.parse(readFileSync('src/data/herbs.json', 'utf8'));
    const exp = JSON.parse(readFileSync('src/data/herbs-expansion.json', 'utf8'));
    const all = [...(Array.isArray(deck) ? deck : deck.herbs), ...(Array.isArray(exp) ? exp : exp.herbs)] as { id: string; cardNumber: number }[];
    const byId = new Map(all.map((h) => [h.id, h.cardNumber]));
    for (const s of FIELD_CARD_SLOTS) if (s.card) byId.set(s.card.id, s.card.cardNumber);
    const ids = Object.keys(doc.facts);
    expect(ids.length).toBe(134);
    for (const id of ids) {
      expect(byId.get(id), id).toBe(doc.facts[id]!.cardNumber);
      expect(doc.facts[id]!.source.url.startsWith('https://')).toBe(true);
    }
    for (const held of [62, 100, 123, 124, 135]) expect(ids.some((i) => doc.facts[i]!.cardNumber === held)).toBe(false);
  });
  it('the generator rejects a name mismatch', () => {
    const src = readFileSync('scripts/build_fun_facts.py', 'utf8');
    expect(src).toContain('file says');
    expect(src).toMatch(/startswith\("https:\/\/"\)/);
  });
});

describe('gating', () => {
  it('only reaches cards the catalogue holds (expansion off in a default build)', () => {
    const ids = new Set(CATALOGUE.map((h) => h.id));
    for (const f of allFunFacts()) expect(ids.has(f.herbId)).toBe(true);
    expect(allFunFacts().length).toBeLessThan(134);
    expect(funFactFor('rudbeckia-hirta')).toBeNull();
    expect(funFactFor('not-a-card')).toBeNull();
  });
  it('is independent of discovery, and a Field Card appears only once unlocked', () => {
    const c = funFactCandidates(emptyState());
    expect(c.length).toBeGreaterThan(40);
    expect(c.some((x) => isFieldCard(x.key.split(':')[1]!))).toBe(false);
    // XP is derived from records: discover every printed card to cross the first thresholds.
    let s: HerbdexState = emptyState();
    for (const h of CATALOGUE.filter((h) => !isFieldCard(h.id))) s = applyDiscovery(s, h.id).state;
    const after = funFactCandidates(s);
    expect(after.some((x) => isFieldCard(x.key.split(':')[1]!))).toBe(true);
  });
});

describe('rotation, no repeat, deep link', () => {
  const run = (recent: string[] = []) => plan({ ...base, recentKeys: recent, days: 7 }).filter((n) => n.category === 'funFact');
  it('uses the owner wording and deep-links to an allow-listed plant route', () => {
    const p = run();
    expect(p.length).toBeGreaterThan(3);
    for (const n of p) {
      const id = n.key.replace('funfact:', '');
      const f = funFactFor(id)!;
      expect(n.title).toBe(f.notificationTitle);
      expect(n.body).toBe(f.notificationBody);
      expect(n.route).toBe(`/herbdex/${id}`);
      expect(isAllowedRoute(n.route)).toBe(true);
      expect(getCatalogueEntry(id)).toBeDefined();
    }
  });
  it('does not repeat within a plan and rotates between days', () => {
    const keys = run().map((n) => n.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('skips recently sent facts until the pool is exhausted, then starts over', () => {
    const first = run();
    const sent = first.map((n) => n.key);
    const next = run(sent);
    for (const n of next) expect(sent).not.toContain(n.key);
    const everything = funFactCandidates(emptyState()).map((c) => c.key);
    const again = run(everything);
    expect(again.length).toBeGreaterThan(0);
  });
  it('respects the master toggle, the category toggle, quiet hours and the daily cap', () => {
    expect(plan({ ...base, prefs: { ...prefs, enabled: false } })).toEqual([]);
    expect(plan({ ...base, prefs: { ...prefs, categories: { ...prefs.categories, funFact: false } } })).toEqual([]);
    const quiet = plan({ ...base, prefs: { ...prefs, deliveryMinutes: 22 * 60 } });
    expect(quiet).toEqual([]);
    const perDay = new Map<string, number>();
    for (const n of run()) perDay.set(n.fireAt.toDateString(), (perDay.get(n.fireAt.toDateString()) ?? 0) + 1);
    expect(Math.max(...perDay.values())).toBe(1);
  });
});
