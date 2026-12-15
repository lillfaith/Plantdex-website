import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('Noteworthy Plants (World > Habitats)', () => {
  const src = code('src/components/regional/NoteworthyPlants.tsx');
  it('sits near the top of Habitats, under the existing state picker, and reads the existing saved state', () => {
    const explorer = code('src/components/learn/HabitatExplorer.tsx');
    expect(explorer.indexOf('<StatePicker />')).toBeLessThan(explorer.indexOf('<NoteworthyPlants />'));
    expect(explorer.indexOf('<NoteworthyPlants />')).toBeLessThan(explorer.indexOf('data-habitat-tiles'));
    expect(src).toContain('useRegionSelection(useRegionScope())');
    expect(src).toContain('<StatePicker');
  });
  it('opens found plants on their normal card page and shows the rest muted, as a state-level count', () => {
    expect(src).toContain('href={`/herbdex/${herb.id}`}');
    expect(src).toContain('opacity-60');
    expect(src).toMatch(/recorded in \{stateName\}/);
  });
});

describe('Look for These (World > Garden)', () => {
  const src = code('src/components/regional/LookForThese.tsx');
  it('sits directly below the landscape and above the companion panel and full plant list', () => {
    const garden = code('src/components/garden/GardenView.tsx');
    const at = garden.indexOf('<LookForThese />');
    expect(at).toBeGreaterThan(garden.indexOf('d2-gscene__art'));
    expect(at).toBeGreaterThan(garden.indexOf('d2-gsheet'));
    expect(at).toBeLessThan(garden.indexOf('All your plants'));
  });
  it('is a photo-first illustrated guide: all three entries open, no accordion, no label, no Scan button, one clue, a tiny greyed card, one small link', () => {
    expect(src).toContain('lf-guide');
    expect(src).not.toMatch(/aria-expanded|userOpen|pick\.label|Common find|data-look-for-scan|Scan a plant|bg-gradient/);
    // One small outlined Identify link per plant opens the ordinary Scan page (no quest parameter); the bottom-nav Scan tab is the main way in.
    expect(src).toContain('href="/scan/"');
    expect(src).toContain('lf-row');
    expect(src).toContain('lf-card-tile');
    expect(src).toContain('NOTEWORTHY_HREF');
    expect(src).toContain('See all {stateName} plants');
    expect(src).toContain('Choose your state');
    const css = read('src/components/regional/look-for.css');
    expect(css).toContain('#fff6e7');
    expect(css).toContain('.d2-sticky'); // the sticky Garden action collapses to one compact row beside the guide
  });
  it('keeps the existing weekly picks and leaves scanning to the bottom-nav Scan tab: no quest parameter, no store, no reducer', () => {
    expect(src).toContain('weeklyPicks(');
    expect(src).not.toMatch(/quest=|region-quest|herbdex-reducer|discover\(|progression/);
    expect(src).toContain('useRegionSelection');
  });
  it('takes its photographs from the reviewed reference list first, then the card artwork', () => {
    const photos = read('src/lib/regional-photos.ts');
    expect(photos).toContain('photosFor(herbId)');
    expect(photos).toContain("source: 'card-art'");
    expect(src).toContain('guidePhotosForAll(');
  });
});

describe('tapping Scan while on Scan starts over', () => {
  it('reloads at the top of the page, only for the Scan tab and only when it is already the current page', () => {
    const nav = code('src/components/SiteNav.tsx');
    expect(nav).toContain('link.scan && active');
    expect(nav).toContain('window.location.reload()');
    expect(nav).toContain('window.scrollTo(0, 0)');
  });
});
