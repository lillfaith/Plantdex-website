'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { readRegionId } from './region-store';
import { startedTrails, TRAIL_START_KEY, withStarted } from './trail-start';

const key = (scope: string) => `${TRAIL_START_KEY}:${scope}`;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith('plantdex.')) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function readRaw(scope: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key(scope));
  } catch {
    return null;
  }
}

const SERVER = '\u0001server';

/** The trails this player has started, on this device, keyed by account like every other local preference. */
export function useTrailStart(scope: string): { started: readonly string[]; ready: boolean; start: (trailId: string) => void } {
  const snapshot = useSyncExternalStore(subscribe, () => JSON.stringify([readRaw(scope), readRegionId(scope)]), () => SERVER);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const started = useMemo(() => {
    if (snapshot === SERVER) return [];
    const [raw, legacy] = JSON.parse(snapshot) as [string | null, string | null];
    return startedTrails(raw, legacy);
  }, [snapshot]);
  const start = useCallback(
    (trailId: string) => {
      try {
        window.localStorage.setItem(key(scope), withStarted(readRaw(scope), trailId));
      } catch {
        // A start that cannot be saved must not break the page.
      }
      emit();
    },
    [scope],
  );
  return { started, ready, start };
}
