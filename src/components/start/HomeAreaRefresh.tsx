'use client';

import { useEffect } from 'react';
import { readHomeArea, saveDeviceArea } from '@/lib/home-area';
import { useRegionScope } from '@/lib/region-scope';

/**
 * "FROM NOW ON": a light, silent refresh of a DEVICE home area.
 *
 * Mounted once in the shell and OFF when `NEXT_PUBLIC_WELCOME_LOCATION` is off (the dynamic import below sits inside
 * that build-time condition, so the geolocation module is not in a flag-off build).
 *
 * THE RULES, each one pinned by `home-area-refresh.test.ts`:
 *   - Only while the saved area's source is `device`. A `manual` area is a player's own word and is never touched.
 *   - Only when the platform says location is ALREADY granted. This never prompts: an unknown permission state is
 *     treated as "no", so a player who said "Not now" or denied is never asked again, and nobody is nagged.
 *   - At most once a day, counted from the last ATTEMPT (a failed one too), so a phone that cannot get a fix does not
 *     retry on every launch.
 *   - A failed, denied or out-of-range reading changes nothing.
 *   - The result is saved through `saveDeviceArea`, which rounds to 0.1 degree and refuses to overwrite a `manual` area.
 */
export const REFRESH_KEY = 'plantdex.home-area-refresh.v1';
export const REFRESH_EVERY_MS = 24 * 60 * 60 * 1000;

/** Pure: should a refresh be attempted now? */
export function refreshDue(area: { source: string } | null, lastAttempt: number | null, now: number): boolean {
  if (!area || area.source !== 'device') return false;
  if (lastAttempt !== null && Number.isFinite(lastAttempt) && now - lastAttempt < REFRESH_EVERY_MS && lastAttempt <= now) return false;
  return true;
}

function readAttempt(scope: string): number | null {
  try {
    const raw = window.localStorage.getItem(`${REFRESH_KEY}:${scope}`);
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}

function writeAttempt(scope: string, at: number): void {
  try {
    window.localStorage.setItem(`${REFRESH_KEY}:${scope}`, String(at));
  } catch {
    /* worst case it tries again next launch */
  }
}

export function HomeAreaRefresh() {
  const scope = useRegionScope();
  useEffect(() => {
    let cancelled = false;
    if (process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on') {
      const now = Date.now();
      if (refreshDue(readHomeArea(scope), readAttempt(scope), now)) {
        void (async () => {
          const mod = await import('@/lib/welcome-location');
          if (!(await mod.locationAlreadyAllowed()) || cancelled) return;
          writeAttempt(scope, now);
          const result = await mod.askForCoarseState();
          if (cancelled || result.kind !== 'state') return;
          saveDeviceArea(scope, { state: result.code, point: result.point }, Date.now());
        })();
      }
    }
    return () => {
      cancelled = true;
    };
  }, [scope]);
  return null;
}
