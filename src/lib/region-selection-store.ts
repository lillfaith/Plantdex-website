'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { readRegionId } from './region-store';
import {
  EVERYWHERE, migrateLegacyRegion, parseSelection, serializeSelection, type RegionSelection,
} from './region-selection';

/**
 * The player's region selection, remembered on this device per account scope.
 *
 * Under `plantdex.` so account deletion's prefix sweep takes every scope, and keyed by the same scope
 * `useRegionScope()` derives (the signed-in user, or `device` when signed out), for the reason `region-store.ts`
 * spells out: one global key handed the first person's choice to everybody after them on a shared browser.
 * No server copy yet (it needs a `profiles` column and a migration, which is not this lane): the UI says
 * "remembered on this device". Reads validate and never throw; a blocked or unreadable store is "never chosen".
 */
export const REGION_SELECTION_KEY = 'plantdex.region-select.v1';

const key = (scope: string) => `${REGION_SELECTION_KEY}:${scope}`;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith(REGION_SELECTION_KEY)) listener();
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

/** The stored selection, or null when this scope has never chosen. */
export function readSelection(scope: string): RegionSelection | null {
  const raw = readRaw(scope);
  if (raw === null) return null;
  try {
    return parseSelection(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeSelection(scope: string, selection: RegionSelection): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key(scope), serializeSelection(selection));
  } catch {
    // A choice that cannot be saved must not break the page that made it.
  }
  emit();
}

/** The pure half: a stored blob (or null) and the legacy region id (or null) in, the effective selection out. */
export function selectionFromStored(raw: string | null, legacy: string | null): RegionSelection {
  let stored: RegionSelection | null = null;
  if (raw !== null) {
    try {
      stored = parseSelection(JSON.parse(raw));
    } catch {
      stored = null;
    }
  }
  return stored ?? migrateLegacyRegion(legacy) ?? EVERYWHERE;
}

/**
 * The effective selection: the stored one, else the migrated legacy Georgia choice, else Everywhere.
 * Migration is a READ, not a write: the legacy key stays as it was and the first real change persists the new shape.
 */
export function effectiveSelection(scope: string): RegionSelection {
  return selectionFromStored(readRaw(scope), readRegionId(scope));
}

const SERVER_SNAPSHOT = '\u0001server';

function snapshotFor(scope: string): string {
  return JSON.stringify([readRaw(scope), readRegionId(scope)]);
}

export function useRegionSelection(scope: string): {
  selection: RegionSelection;
  ready: boolean;
  update: (next: (current: RegionSelection) => RegionSelection) => void;
} {
  /*
   * THE SELECTION IS DERIVED FROM THE SNAPSHOT AND NOTHING ELSE. Reading localStorage again inside the render would
   * hand hydration a different answer from the server's, which is React error #418; the server snapshot is a fixed
   * string that decodes to Everywhere, and the client snapshot replaces it after hydration.
   */
  const snapshot = useSyncExternalStore(subscribe, () => snapshotFor(scope), () => SERVER_SNAPSHOT);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const selection = useMemo(() => {
    if (snapshot === SERVER_SNAPSHOT) return EVERYWHERE;
    const [raw, legacy] = JSON.parse(snapshot) as [string | null, string | null];
    return selectionFromStored(raw, legacy);
  }, [snapshot]);
  const update = useCallback(
    (next: (current: RegionSelection) => RegionSelection) => writeSelection(scope, next(effectiveSelection(scope))),
    [scope],
  );
  return { selection, ready, update };
}
