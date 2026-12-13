import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** SEED SHELF x EXPANSION (AUTOMATED). A shelved species that gains an active card sprouts; nothing is granted. */
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load(mode: 'off' | 'active') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_EXPANSION', mode);
  return { shelf: await import('./seed-shelf'), state: await import('./herbdex-state') };
}

const entryFor = (shelf: typeof import('./seed-shelf'), scientificName: string) =>
  ({ scientificName } as Parameters<typeof shelf.cardFor>[0]);

describe('a shelved species whose card is now active', () => {
  it('stays waiting in a default build and sprouts, ungranted, in an active build', async () => {
    const off = await load('off');
    expect(off.shelf.cardFor(entryFor(off.shelf, 'Cornus florida'))).toBeNull();
    const on = await load('active');
    const e = entryFor(on.shelf, 'Cornus florida');
    expect(on.shelf.cardFor(e)).toBe('cornus-florida');
    const empty = on.state.emptyState();
    expect(on.shelf.shelfStatus(e as never, empty)).toBe('sprouted');
    // sprouting never writes a discovery: the state is still empty
    expect(empty.discoveries).toEqual({});
  });
  it('becomes grown only once the card is genuinely discovered', async () => {
    const on = await load('active');
    const e = entryFor(on.shelf, 'Cornus florida') as never;
    const found = { ...on.state.emptyState(), discoveries: { 'cornus-florida': '2026-01-01T00:00:00.000Z' } };
    expect(on.shelf.shelfStatus(e, found)).toBe('grown');
  });
  it('does not sprout a held species or a relative', async () => {
    const on = await load('active');
    for (const name of ['Eriogonum fasciculatum', 'Artemisia frigida', 'Cornus sericea', 'Berberis thunbergii']) {
      expect(on.shelf.cardFor(entryFor(on.shelf, name)), name).toBeNull();
    }
  });
  it('the shelf carries no rescan prompt or button for a packet that is not plantable', () => {
    const src = readFileSync(join(import.meta.dirname, '..', 'components', 'seedshelf', 'SeedShelfView.tsx'), 'utf8');
    expect(src).not.toContain('Find it again with the camera');
    expect(src).not.toContain('Scan it to collect');
  });
});
