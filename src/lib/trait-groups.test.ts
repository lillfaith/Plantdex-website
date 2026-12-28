import { describe, expect, it } from 'vitest';
import { COLLECTIBLE_CARDS } from './deck';
import { matchesTraitGroup, TRAIT_GROUPS, ungroupedTraits } from './trait-groups';

describe('the traditional-use filter groups', () => {
  it('lists every healing-trait phrase any card prints, so no card is unreachable', () => {
    expect(ungroupedTraits(COLLECTIBLE_CARDS)).toEqual([]);
  });
  it('groups related words under one button', () => {
    const skin = COLLECTIBLE_CARDS.filter((herb) => matchesTraitGroup(herb, 'skin'));
    expect(skin.length).toBeGreaterThan(5);
    const printed = new Set(skin.flatMap((herb) => herb.back.healingTraits.map((t) => t.toLowerCase())));
    expect(printed.has('skin care') && printed.has('wound support')).toBe(true);
  });
  it('treats the card\'s own abbreviations as the spelled-out word', () => {
    const fake = (trait: string) => ({ back: { healingTraits: [trait] } }) as never;
    expect(matchesTraitGroup(fake('Anti-inflam.'), 'anti-inflammatory')).toBe(true);
    expect(matchesTraitGroup(fake('Antimicrob.'), 'immune')).toBe(true);
    expect(matchesTraitGroup(fake('Nothing'), 'immune')).toBe(false);
  });
  it('has unique ids and every group matches at least one card', () => {
    expect(new Set(TRAIT_GROUPS.map((g) => g.id)).size).toBe(TRAIT_GROUPS.length);
    for (const group of TRAIT_GROUPS) expect(COLLECTIBLE_CARDS.some((h) => matchesTraitGroup(h, group.id)), group.id).toBe(true);
  });
});
