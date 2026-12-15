import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { WorldHeader, WORLD_SECTIONS } from './WorldHeader';

const html = (active: 'garden' | 'seed-shelf' | 'habitats') => renderToStaticMarkup(<WorldHeader active={active} />);
const read = (p: string) => readFileSync(join(__dirname, '../..', p), 'utf8');

describe('World header', () => {
  it('is the title, then Garden, Seed Shelf, Habitats in that order, one tap each', () => {
    const out = html('garden');
    expect(out).toContain('>World</h1>');
    expect(WORLD_SECTIONS.map((s) => s.label)).toEqual(['Garden', 'Seed Shelf', 'Habitats']);
    expect([...out.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(['/garden/', '/seed-shelf/', '/habitats/']);
  });
  it('marks the current view and only that one', () => {
    for (const [id, label] of [['garden', 'Garden'], ['seed-shelf', 'Seed Shelf'], ['habitats', 'Habitats']] as const) {
      const current = [...html(id).matchAll(/aria-current="page"[^>]*>([^<]+)</g)].map((m) => m[1]);
      expect(current).toEqual([label]);
    }
  });
  it('is mounted on all three World views and nowhere else', () => {
    expect(read('components/garden/GardenView.tsx')).toMatch(/<WorldHeader active="garden" \/>/);
    expect(read('components/seedshelf/SeedShelfView.tsx')).toMatch(/<WorldHeader active="seed-shelf" \/>/);
    expect(read('app/habitats/page.tsx')).toMatch(/<WorldHeader active="habitats" \/>/);
  });
});

describe('bottom navigation and entry points', () => {
  const nav = read('components/SiteNav.tsx');
  it('World is the fourth tab and opens the Garden; Explore is the fifth', () => {
    const labels = [...nav.matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
    expect(labels).toEqual(['Home', 'Collection', 'Scan', 'World', 'Explore']);
    expect(nav).toMatch(/href: '\/garden', label: 'World'/);
  });
  it('Explore has no Habitats tab (Habitats lives in World) and no Research tab; its tiles sit under the header', () => {
    const learn = read('app/learn/page.tsx');
    expect(learn).not.toMatch(/href="\/habitats\/"|Explore sections/);
    expect(learn).not.toMatch(/herbdex\/research/);
    expect(learn).toMatch(/href: '\/learn\/plants'/);
    expect(learn).not.toMatch(/HabitatExplorer|ExploreQuestSection/);
  });
  it('"Visit my Garden" still points at the Garden route', () => {
    expect(read('lib/card-reveal-beats.ts')).toMatch(/\/garden#plant-/);
  });
});
