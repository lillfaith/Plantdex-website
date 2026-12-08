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

/**
 * The effective selection: the stored one, else the migrated legacy Georgia choice, else Everywhere.
 * Migration is a READ, not a write: the legacy key stays as it was and the first real change persists the new shape.
 */
export function effectiveSelection(scope: string): RegionSelection {
  return readSelection(scope) ?? migrateLegacyRegion(readRegionId(scope)) ?? EVERYWHERE;
}

export function useRegionSelection(scope: string): {
  selection: RegionSelection;
  ready: boolean;
  update: (next: (current: RegionSelection) => RegionSelection) => void;
} {
  // The snapshot is the raw string pair, so useSyncExternalStore compares by value and does not loop on a fresh object.
  const snapshot = useSyncExternalStore(
    subscribe,
    () => `${readRaw(scope) ?? ''}\u0000${scope && typeof window !== 'undefined' ? safeLegacy(scope) : ''}`,
    () => '\u0000',
  );
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  // `snapshot` changes exactly when either source does, which is what makes this derivation safe to memoise on it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const selection = useMemo(() => effectiveSelection(scope), [scope, snapshot]);
  const update = useCallback(
    (next: (current: RegionSelection) => RegionSelection) => writeSelection(scope, next(effectiveSelection(scope))),
    [scope],
  );
  return { selection, ready, update };
}

function safeLegacy(scope: string): string {
  return readRegionId(scope) ?? '';
}
