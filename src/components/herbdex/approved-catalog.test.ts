import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOGUE, DIGITAL_ONLY_ENTRIES } from '@/lib/catalogue';
import { PRINTED_CARDS } from '@/lib/deck';

/**
 * THE PLAYABLE CATALOGUE IS THE APPROVED ONE: 45 printed cards (#01-45) plus the nine Field Cards (#48-56).
 * The 85-card expansion (#57 onwards, docs/expansion/audit/inventory.csv) is held and flagged off; none of
 * its ids may appear in anything a player can reach, so a preview build can never show one.
 */
describe('approved catalogue only', () => {
  const expansionIds = readFileSync('docs/expansion/audit/inventory.csv', 'utf8')
    .split('\n')
    .slice(1)
    .map((line) => line.split(','))
    .filter((cols) => Number(cols[0]) >= 57)
    .map((cols) => cols[1])
    .filter((id): id is string => Boolean(id));

  it('reads a real expansion inventory (so the check below is not vacuous)', () => {
    expect(expansionIds.length).toBeGreaterThanOrEqual(5);
  });

  it('holds exactly 45 printed and 9 field cards', () => {
    expect(PRINTED_CARDS).toHaveLength(45);
    expect(DIGITAL_ONLY_ENTRIES).toHaveLength(9);
    expect(CATALOGUE).toHaveLength(54);
  });

  it('contains no expansion id and no card number above 56', () => {
    const ids = new Set(CATALOGUE.map((herb) => herb.id));
    for (const id of expansionIds) expect(ids.has(id), id).toBe(false);
    for (const herb of CATALOGUE) expect(herb.cardNumber, herb.id).toBeLessThanOrEqual(56);
  });
});
