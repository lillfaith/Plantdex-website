'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { activeQuest, parseQuestOrigin, type ActiveQuest, type QuestOrigin } from '@/lib/quest-entry';
import { useRegionScope } from '@/lib/region-scope';
import { useRegion } from '@/lib/region-store';
import { useHerbdex } from '@/state/HerbdexProvider';

/** The player's active, resumable quest from the region they chose and the discoveries they hold. Null until both are read. */
export function useActiveQuest(): ActiveQuest | null {
  const scope = useRegionScope();
  const { region, ready: regionReady } = useRegion(scope);
  const { state, ready } = useHerbdex();
  return useMemo(
    () => (regionReady && ready ? activeQuest({ regionId: region?.id ?? null, discoveries: state.discoveries }) : null),
    [regionReady, ready, region?.id, state.discoveries],
  );
}

const noop = () => () => {};
const search = () => (typeof window === 'undefined' ? '' : window.location.search);

/** Where this Scan visit was opened from, if from a quest. Display-only: it feeds a back link and a progress line, nothing else. */
export function useQuestOrigin(): QuestOrigin | null {
  const raw = useSyncExternalStore(noop, search, () => '');
  return useMemo(() => parseQuestOrigin(raw), [raw]);
}
