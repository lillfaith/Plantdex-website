import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { countCountableSightings, isCountableSightingDate } from './sighting-dates';
import { qualifiesForMastery } from './mastery';
import { reconcileMastery as reduce } from './herbdex-reducer';
import { emptyState } from './herbdex-state';

const NOW = new Date('2026-12-08T12:00:00Z');
const HERB = 'taraxacum-officinale';

describe('sighting dates', () => {
  it('counts today, the past and one day of timezone slack; refuses later and malformed dates', () => {
    expect(isCountableSightingDate('2026-12-08', NOW)).toBe(true);
    expect(isCountableSightingDate('2020-01-01', NOW)).toBe(true);
    expect(isCountableSightingDate('2026-12-09', NOW)).toBe(true);
    expect(isCountableSightingDate('2026-12-10', NOW)).toBe(false);
    expect(isCountableSightingDate('2999-01-01', NOW)).toBe(false);
    expect(isCountableSightingDate('2026-02-30', NOW)).toBe(false);
    expect(isCountableSightingDate('tomorrow', NOW)).toBe(false);
    expect(isCountableSightingDate(undefined, NOW)).toBe(false);
  });

  it('a future-dated sighting does not master a learned card', () => {
    const state = { ...emptyState(), discoveries: { [HERB]: 'a' }, learned: { [HERB]: 'b' } };
    const future = countCountableSightings([{ herbId: HERB, date: '2999-01-01' }], NOW);
    expect(qualifiesForMastery(state, HERB, future[HERB] ?? 0)).toBe(false);
    expect(reduce(state, future).state.mastered[HERB]).toBeUndefined();
    const real = countCountableSightings([{ herbId: HERB, date: '2026-12-01' }], NOW);
    expect(reduce(state, real).state.mastered[HERB]).toBeDefined();
  });

  it('never revokes mastery already recorded', () => {
    const state = { ...emptyState(), discoveries: { [HERB]: 'a' }, learned: { [HERB]: 'b' }, mastered: { [HERB]: 'c' } };
    expect(reduce(state, {}).state.mastered[HERB]).toBe('c');
  });

  it('the authoritative server path reads the date and applies the same rule', () => {
    const fn = readFileSync('supabase/functions/herbdex-action/index.ts', 'utf8');
    expect(fn).toContain("select('herb_id, date, identification_provider')");
    expect(fn).toContain('countCountableSightings');
    const migration = readFileSync('supabase/migrations/0021_sighting_date_not_future.sql', 'utf8');
    expect(migration).toMatch(/WRITTEN, NOT APPLIED/);
  });
});

describe('lookup-only notes', () => {
  it('are ignored by the shared counter, and the server reads the column that carries the mark', () => {
    const counts = countCountableSightings(
      [
        { herbId: HERB, date: '2026-12-01', identificationProvider: 'plantnet+lookup' },
        { herbId: HERB, date: '2026-12-01', identificationProvider: 'plantnet' },
        { herbId: HERB, date: '2026-12-01' },
      ],
      NOW,
    );
    expect(counts[HERB]).toBe(2);
    const edge = readFileSync('supabase/functions/herbdex-action/index.ts', 'utf8');
    expect(edge).toContain("select('herb_id, date, identification_provider')");
    expect(edge).toContain('identificationProvider:');
  });
});
