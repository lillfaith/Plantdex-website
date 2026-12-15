'use client';

import { useEffect, useState } from 'react';
import { gardenWeatherDecision, reliableAreaFor, type GardenWeather } from '@/lib/garden-weather';
import { readHomeArea, sharedPoint } from '@/lib/home-area';
import { useHomeArea } from '@/state/useHomeArea';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateCodeOf } from '@/lib/state-selection';
import { loadStationFeed } from '@/lib/while-away/station-client';
import type { StationFeed } from '@/lib/while-away/station-weather';

/**
 * The weather over the Garden sky, or null (the normal time-of-day sky). OFF unless `NEXT_PUBLIC_GARDEN_WEATHER=on`, and TEST only.
 *
 * It works from any state: a saved home area (or the chosen state) names the state; a coarse home point gives the nearest station and full weather, a single-region
 * state gives full weather from the state's station, and a broad state without a point gets the sky cover only (never rain, snow, thunder or wind). It reuses the SHARED station source behind "While You Were Away" (`loadStationFeed`: the device copy first, then the `weather-observations` function and its
 * hourly server cache), so this adds no second request path, no key and no cache of its own. It asks for nothing when the chosen state is too broad for one
 * station for rain and wind (those are never shown then), and it sends the state code plus, only when the player has a home area that carries one, a coarse point (0.1 degree). The decision is re-made every minute and when the app returns to the
 * foreground, against the clock at that moment, so a reading that ages past 90 minutes drops away without a reload.
 */
export function gardenWeatherEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GARDEN_WEATHER === 'on';
}

export function useGardenWeather(): GardenWeather | null {
  const scope = useRegionScope();
  const { selection, ready } = useRegionSelection(scope);
  const { area: home } = useHomeArea();
  // WHERE THE PLAYER IS beats what they are browsing: a saved home state is used for the sky even while another state is selected for the plant lists,
  // and with no state selected at all the home state still gives a sky. With neither there is no weather (nothing is guessed).
  const browsed = ready ? stateCodeOf(selection) : null;
  const code = home?.state && reliableAreaFor(home.state) !== 'no-state' ? home.state : browsed;
  const nearHome = !!code && home?.state === code && home.lat !== undefined;
  const enabled = gardenWeatherEnabled() && reliableAreaFor(code, nearHome) !== 'no-state';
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
      const home = readHomeArea(scope);
      const near = home && home.state === code ? sharedPoint(scope) : null;
      void loadStationFeed(kv, code, Date.now(), undefined, near).then((next) => {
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
  }, [enabled, code, scope]);

  if (!enabled || now === null) return null;
  const decision = gardenWeatherDecision(code, feed, now);
  return decision.used ? decision.weather : null;
}
