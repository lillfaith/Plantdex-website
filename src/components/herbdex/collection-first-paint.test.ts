import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The collection page leads with its cards: the progress panel is folded (closed by default) above the grid and nothing but the notice and the plant-id links precede the grid heading. */
const src = readFileSync('src/app/herbdex/page.tsx', 'utf8');
const at = (needle: string) => {
  const i = src.indexOf(needle);
  expect(i, needle).toBeGreaterThan(-1);
  return i;
};

describe('collection first paint', () => {
  it('folds the Field Naturalist panel in a details element that is not open by default', () => {
    const open = src.slice(at('<details className'), at('</summary>'));
    expect(open).not.toMatch(/\sopen[\s>=]/);
    expect(at('<CollectionHeader />')).toBeGreaterThan(at('<details'));
    expect(at('<CollectionHeader />')).toBeLessThan(at('</details>'));
  });
  it('puts heading and grid before the board, first-quest, recent and research blocks', () => {
    const grid = at('<HerbGrid');
    for (const later of ['<FieldBoardCard />', '<FirstQuestCard />', '<RecentFindsStrip />', '<ResearchTeaser />']) {
      expect(at(later), later).toBeGreaterThan(grid);
    }
  });
});
