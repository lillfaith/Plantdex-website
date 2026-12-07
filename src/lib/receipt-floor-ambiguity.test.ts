import { describe, expect, it } from 'vitest';
import {
  RECEIPT_MIN_SCORE,
  meetsReceiptFloor,
  receiptItemsFor,
  type CaptureCandidate,
} from './observation-capture-receipt';
import type { PlantMatch } from './plant-match';
import { decideConfirm, shouldClaim } from './scan-receipt';

// Ambiguous identifications against the provisional receipt floor (0.15). The floor is per CANDIDATE, not per leader.
const match = (herbId: string, over: Partial<PlantMatch> = {}): PlantMatch => ({
  kind: 'exact',
  eligibility: 'exact',
  confirmable: true,
  herbId,
  observedTaxon: { providerName: herbId, name: herbId, key: herbId, rank: 'species', hybrid: false },
  ...over,
});
const c = (herbId: string, score: number | undefined, pos: 'top' | 'listed', over: Partial<PlantMatch> = {}): CaptureCandidate => ({
  match: match(herbId, over),
  rankPosition: pos,
  speciesConfidence: 'low',
  score,
});
const ids = (list: CaptureCandidate[]) => receiptItemsFor(list).map((i) => i.herb_id);

describe('receipt floor on ambiguous identifications', () => {
  it('several close candidates all above the floor each earn a receipt, top and listed alike', () => {
    expect(ids([c('a', 0.31, 'top'), c('b', 0.29, 'listed'), c('d', 0.27, 'listed')])).toEqual(['a', 'b', 'd']);
  });
  it('a low-score LEADING candidate earns nothing, and a weaker listed one cannot either', () => {
    expect(ids([c('a', 0.1, 'top'), c('b', 0.09, 'listed')])).toEqual([]);
  });
  it('a non-leading candidate is judged on its own score: above the floor earns, below does not', () => {
    expect(ids([c('a', 0.6, 'top'), c('b', 0.16, 'listed'), c('d', 0.14, 'listed')])).toEqual(['a', 'b']);
  });
  it('exactly 0.15 passes and the nearest double below it does not', () => {
    expect(meetsReceiptFloor(0.15)).toBe(true);
    expect(meetsReceiptFloor(0.15 - Number.EPSILON)).toBe(false);
    expect(ids([c('a', 0.15, 'top')])).toEqual(['a']);
    expect(ids([c('a', 0.1499, 'top')])).toEqual([]);
  });
  it('genus-card candidates follow the same floor; legacyGenus never earns whatever the score', () => {
    expect(ids([c('a', 0.2, 'top', { eligibility: 'genusCard' })])).toEqual(['a']);
    expect(ids([c('a', 0.14, 'top', { eligibility: 'genusCard' })])).toEqual([]);
    expect(ids([c('a', 0.9, 'top', { eligibility: 'legacyGenus' })])).toEqual([]);
  });
  it('score does not promote a candidate that is not confirmable', () => {
    expect(ids([c('a', 0.95, 'top', { confirmable: false })])).toEqual([]);
  });
  it('one receipt per card even when two candidates resolve to it (the higher-listed one wins)', () => {
    expect(ids([c('a', 0.4, 'top'), c('a', 0.2, 'listed')])).toEqual(['a']);
  });
  it('the client skips a claim the server would refuse: chosen candidate below the floor', () => {
    const base = { channel: 'collect', signedIn: true, wasHeld: false, receipt: { id: 'rcpt_x' } } as unknown as Parameters<typeof shouldClaim>[0];
    expect(shouldClaim({ ...base, score: RECEIPT_MIN_SCORE - 0.001 })).toBe(false);
    expect(shouldClaim({ ...base, score: RECEIPT_MIN_SCORE })).toBe(true);
    expect(typeof decideConfirm).toBe('function');
  });
});
