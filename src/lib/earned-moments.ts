import type { HerbdexState } from './types';
import { progressFromState } from './progression';
import { slotsUnlockedAt } from './field-cards';

/**
 * EARNED MOMENTS: a level-up or a mastery, derived from the
 * TRANSITION between two authoritative snapshots and never from a render or a click.
 *
 * Pure: no clock, no randomness, no storage. Awards nothing and changes no threshold; it only
 * observes what the existing reducers already recorded. Forward only: a lower level or an id
 * already present in `prev` is not news, so an account switch, a stale response or a reload
 * cannot read as a reward.
 */
export type EarnedMoment =
  | { id: string; kind: 'level-up'; fromLevel: number; toLevel: number }
  | { id: string; kind: 'mastery'; herbId: string }
  | { id: string; kind: 'field-card'; ordinal: number };

export interface EarnedSnapshot {
  level: number;
  masteredIds: readonly string[];
  /** The Field Card slots this XP has reached (derived from XP, never stored). Optional so a snapshot built without it announces nothing. */
  fieldCardOrdinals?: readonly number[];
}

export const levelUpId = (toLevel: number): string => `level-up:${toLevel}`;
export const masteryId = (herbId: string): string => `mastery:${herbId}`;
export const fieldCardId = (ordinal: number): string => `field-card:${ordinal}`;

export function snapshotOf(state: HerbdexState): EarnedSnapshot {
  return {
    level: progressFromState(state).level,
    masteredIds: Object.keys(state.mastered).sort(),
    fieldCardOrdinals: slotsUnlockedAt(progressFromState(state).xp).map((slot) => slot.ordinal),
  };
}

export function deriveEarnedMoments(
  prev: EarnedSnapshot,
  next: EarnedSnapshot,
  announced: ReadonlySet<string>,
): EarnedMoment[] {
  const moments: EarnedMoment[] = [];

  // Two levels at once is ONE moment, to the final level.
  if (next.level > prev.level) {
    moments.push({
      id: levelUpId(next.level),
      kind: 'level-up',
      fromLevel: prev.level,
      toLevel: next.level,
    });
  }

  const hadMastered = new Set(prev.masteredIds);
  for (const herbId of next.masteredIds) {
    if (!hadMastered.has(herbId)) {
      moments.push({ id: masteryId(herbId), kind: 'mastery', herbId });
    }
  }

  // A Field Card the player's XP has just reached: one moment per slot, announced AFTER the discovery screen that earned the XP (the host waits while a dialog is open).
  if (prev.fieldCardOrdinals && next.fieldCardOrdinals) {
    const had = new Set(prev.fieldCardOrdinals);
    for (const ordinal of next.fieldCardOrdinals) {
      if (!had.has(ordinal)) moments.push({ id: fieldCardId(ordinal), kind: 'field-card', ordinal });
    }
  }

  return moments.filter((moment) => !announced.has(moment.id));
}

/** The furthest-forward union of two snapshots: a baseline never moves backwards. */
export function mergeForward(a: EarnedSnapshot, b: EarnedSnapshot): EarnedSnapshot {
  return {
    level: Math.max(a.level, b.level),
    masteredIds: [...new Set([...a.masteredIds, ...b.masteredIds])],
    fieldCardOrdinals: [...new Set([...(a.fieldCardOrdinals ?? []), ...(b.fieldCardOrdinals ?? [])])].sort((x, y) => x - y),
  };
}
