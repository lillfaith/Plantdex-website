'use client';

import { useSyncExternalStore } from 'react';
import { lightAt, SKY_RECHECK_MS, skyPhaseAt, type SkyPhase } from '@/lib/garden-sky';

/**
 * The Garden's sky phase, from the device clock. The clock is read on every check (never cached), so a changed time zone, a daylight-saving jump or a manual
 * clock change shows up on the next one. While the Garden is mounted it re-checks once a minute and the moment the app comes back to the foreground.
 * The server render is `night`; the client's first snapshot replaces it before the first paint, so the correct sky is up on first render.
 */
function subscribe(notify: () => void): () => void {
  const timer = setInterval(notify, SKY_RECHECK_MS);
  const onVisible = () => {
    if (document.visibilityState === 'visible') notify();
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('pageshow', notify);
  window.addEventListener('focus', notify);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('pageshow', notify);
    window.removeEventListener('focus', notify);
  };
}

const read = (): SkyPhase => skyPhaseAt(new Date());
const server = (): SkyPhase => 'night';

export function useGardenSky(): SkyPhase {
  return useSyncExternalStore(subscribe, read, server);
}

const readLight = (): number => lightAt(new Date());
const serverLight = (): number => 0.78;

/** The scene's brightness for the device clock: dimmer at night, brightest in the afternoon. Same subscription and checks as the phase. */
export function useGardenLight(): number {
  return useSyncExternalStore(subscribe, readLight, serverLight);
}
