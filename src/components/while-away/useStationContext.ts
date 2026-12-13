'use client';

import { useEffect, useState } from 'react';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateCodeOf } from '@/lib/state-selection';
import { stateByCode } from '@/lib/species-regions';
import { loadStationFeed } from '@/lib/while-away/station-client';
import type { StationFeed } from '@/lib/while-away/station-weather';

/**
 * The shared station feed for the state the player chose, or nulls. It is INPUT to the plant rules, not something to show: the Home panel renders
 * plant updates only. Reloads when the app comes back to the foreground; the device copy (an hour) and the server cache keep that cheap.
 */
export function useStationContext(enabled: boolean, nowMs: () => number): { feed: StationFeed | null; stateCode: string | null } {
  const { selection, ready: regionReady } = useRegionSelection(useRegionScope());
  const code = regionReady ? stateCodeOf(selection) : null;
  // The same 49 states the species data covers, and the same 49 the edge function's allow-list holds (pinned by a test).
  const stateCode = code && stateByCode(code) ? code : null;
  const [feed, setFeed] = useState<StationFeed | null>(null);

  useEffect(() => {
    if (!enabled || !stateCode) return;
    let kv: Storage;
    try {
      kv = window.localStorage;
    } catch {
      return;
    }
    let cancelled = false;
    const load = () => {
      void loadStationFeed(kv, stateCode, nowMs()).then((next) => {
        if (!cancelled) setFeed(next);
      });
    };
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, stateCode, nowMs]);

  return { feed: enabled && stateCode ? feed : null, stateCode: enabled ? stateCode : null };
}
