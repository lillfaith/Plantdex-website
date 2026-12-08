import { COLLECTIBLE_CARDS } from './deck';
import { collectionOf, COLLECTIONS, type Collection } from './collection';
import type { HerbdexState } from './types';

/**
 * PER-COLLECTION AND OVERALL PROGRESS (pure; reads state, stores nothing).
 *
 * "Collection %" surfaces everywhere else in the app keep meaning COLLECTION 01 (so a player
 * at 45/45 does not see their completion drop on activation day). This module is how a surface
 * that wants the wider picture asks for it, per collection or across every collectible card.
 * Field Cards are a different kind (XP-unlocked, no learning or mastery) and are not counted.
 */
export interface CollectionProgress {
  collection: Collection;
  total: number;
  discovered: number;
  learned: number;
  mastered: number;
}

export function collectionProgress(state: HerbdexState): CollectionProgress[] {
  return COLLECTIONS.filter((c) => c.medium === 'printed' || COLLECTIBLE_CARDS.some((h) => collectionOf(h).id === c.id)).map(
    (collection) => {
      const cards = COLLECTIBLE_CARDS.filter((h) => collectionOf(h).id === collection.id);
      const has = (rec: Record<string, string>) => cards.filter((h) => rec[h.id]).length;
      return {
        collection,
        total: cards.length,
        discovered: has(state.discoveries),
        learned: has(state.learned),
        mastered: has(state.mastered),
      };
    },
  );
}

export function overallProgress(state: HerbdexState): Omit<CollectionProgress, 'collection'> {
  const rows = collectionProgress(state);
  const sum = (k: 'total' | 'discovered' | 'learned' | 'mastered') => rows.reduce((n, r) => n + r[k], 0);
  return { total: sum('total'), discovered: sum('discovered'), learned: sum('learned'), mastered: sum('mastered') };
}
