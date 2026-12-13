'use client';

import { useEffect, useState } from 'react';
import { gardenWeatherDecision, reliableAreaFor, type GardenWeather } from '@/lib/garden-weather';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateCodeOf } from '@/lib/state-selection';
import { loadStationFeed } from '@/lib/while-away/station-client';
import type { StationFeed } from '@/lib/while-away/station-weather';

/**
 * The weather over the Garden sky, or null (the normal time-of-day sky). OFF unless `NEXT_PUBLIC_GARDEN_WEATHER=on`, and TEST only.
 *
 * It reuses the SHARED station source behind "While You Were Away" (`loadStationFeed`: the device copy first, then the `weather-observations` function and its
 * hourly server cache), so this adds no second request path, no key and no cache of its own. It asks for nothing when the chosen state is too broad for one
 * station (no request is made at all), and it sends nothing but that state code. The decision is re-made every minute and when the app returns to the
 * foreground, against the clock at that moment, so a reading that ages past 90 minutes drops away without a reload.
 */
export function gardenWeatherEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GARDEN_WEATHER === 'on';
}

export function useGardenWeather(): GardenWeather | null {
  const { selection, ready } = useRegionSelection(useRegionScope());
  const code = ready ? stateCodeOf(selection) : null;
  const enabled = gardenWeatherEnabled() && reliableAreaFor(code) === 'ok';
  const [feed, setFeed] = useState<StationFeed | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled || !code) return;
    let kv: Storage | null = null;
    try {
      kv = window.localStorage;
    } catch {
      kv = null;
    }
    let cancelled = false;
    const load = () => {
      void loadStationFeed(kv, code, Date.now()).then((next) => {
        if (!cancelled) {
          setFeed(next);
          setNow(Date.now());
        }
      });
    };
    const tick = () => setNow(Date.now());
    load();
    const timer = setInterval(tick, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, code]);

  if (!enabled || now === null) return null;
  const decision = gardenWeatherDecision(code, feed, now);
  return decision.used ? decision.weather : null;
}
