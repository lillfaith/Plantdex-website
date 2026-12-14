import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** RESTORE/V1: the collection leads with the ORIGINAL player header (avatar, level, gradient XP bar, three counts), unfolded, and then its cards. */
const src = readFileSync('src/app/herbdex/page.tsx', 'utf8');
const at = (needle: string) => {
  const i = src.indexOf(needle);
  expect(i, needle).toBeGreaterThan(-1);
  return i;
};

describe('collection first paint', () => {
  it('shows the player header first and unfolded, ahead of the cards', () => {
    expect(at('<CollectionHeader />')).toBeLessThan(at('<HerbGrid'));
    expect(src).not.toMatch(/<details[^>]*data-part="progress"/);
  });
  it('puts heading and grid before the recent and research blocks, and no longer carries the board, first-quest or hint boxes', () => {
    const grid = at('<HerbGrid');
    for (const later of ['<RecentFindsStrip />', '<ResearchTeaser />']) {
      expect(at(later), later).toBeGreaterThan(grid);
    }
    for (const gone of ['<FieldBoardCard />', '<FirstQuestCard />', '<FirstUseHint', '<BeyondCollection />']) expect(src).not.toContain(gone);
  });
});
