'use client';

import { useEffect, useState } from 'react';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateCodeOf } from '@/lib/state-selection';
import { stateByCode } from '@/lib/species-regions';
import { readHomeArea, sharedPoint } from '@/lib/home-area';
import { loadStationFeed } from '@/lib/while-away/station-client';
import type { StationFeed } from '@/lib/while-away/station-weather';

/**
 * The shared station feed for the state the player chose, or nulls. It is INPUT to the plant rules, not something to show: the Home panel renders
 * plant updates only. Reloads when the app comes back to the foreground; the device copy (an hour) and the server cache keep that cheap.
 */
export function useStationContext(enabled: boolean, nowMs: () => number): { feed: StationFeed | null; stateCode: string | null } {
  const scope = useRegionScope();
  const { selection, ready: regionReady } = useRegionSelection(scope);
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
      // The coarse home point, when the saved area is in this state; otherwise the state alone.
      const home = readHomeArea(scope);
      const near = home && home.state === stateCode ? sharedPoint(scope) : null;
      void loadStationFeed(kv, stateCode, nowMs(), undefined, near).then((next) => {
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
  }, [enabled, stateCode, nowMs, scope]);

  return { feed: enabled && stateCode ? feed : null, stateCode: enabled ? stateCode : null };
}
