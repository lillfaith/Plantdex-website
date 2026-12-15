'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { activeQuest, parseQuestOrigin, type ActiveQuest, type QuestOrigin } from '@/lib/quest-entry';
import { useRegionScope } from '@/lib/region-scope';
import { useTrailStart } from '@/lib/trail-start-store';
import { useHerbdex } from '@/state/HerbdexProvider';

/** The player's active, resumable quest: a trail they started, and the discoveries they hold. Null until both are read. */
export function useActiveQuest(): ActiveQuest | null {
  const scope = useRegionScope();
  const { started, ready: regionReady } = useTrailStart(scope);
  const { state, ready } = useHerbdex();
  // The most recently started trail that is not finished. Starting a second trail never resets the first; its progress is derived and stays.
  return useMemo(
    () =>
      regionReady && ready
        ? ([...started].reverse().map((id) => activeQuest({ regionId: id, discoveries: state.discoveries })).find(Boolean) ?? null)
        : null,
    [regionReady, ready, started, state.discoveries],
  );
}

const noop = () => () => {};
const search = () => (typeof window === 'undefined' ? '' : window.location.search);

/** Where this Scan visit was opened from, if from a quest. Display-only: it feeds a back link and a progress line, nothing else. */
export function useQuestOrigin(): QuestOrigin | null {
  const raw = useSyncExternalStore(noop, search, () => '');
  return useMemo(() => parseQuestOrigin(raw), [raw]);
}

/** The trail the player most recently started (finished or not), for surfaces that name it: the plant profile's related goal. */
export function useLatestStartedTrail(): string | null {
  const scope = useRegionScope();
  const { started, ready } = useTrailStart(scope);
  return ready ? (started[started.length - 1] ?? null) : null;
}
