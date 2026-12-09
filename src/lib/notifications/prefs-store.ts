'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { NOTIFICATION_PREFS_KEY, parsePrefs, readPrefs, writePrefs } from './preferences';
import type { NotificationPrefs } from './types';

const listeners = new Set<() => void>();
const SERVER = '\u0001server';

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith(NOTIFICATION_PREFS_KEY)) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function snapshotFor(scope: string): string {
  try {
    return window.localStorage.getItem(`${NOTIFICATION_PREFS_KEY}:${scope}`) ?? '';
  } catch {
    return '';
  }
}

/** Notification preferences for one account scope, kept in step across components on the page. */
export function useNotificationPrefs(scope: string): {
  prefs: NotificationPrefs;
  ready: boolean;
  update: (next: (current: NotificationPrefs) => NotificationPrefs) => void;
} {
  const snapshot = useSyncExternalStore(subscribe, () => snapshotFor(scope), () => SERVER);
  const ready = snapshot !== SERVER;
  const prefs = useMemo(() => {
    if (!snapshot || snapshot === SERVER) return parsePrefs(null);
    try {
      return parsePrefs(JSON.parse(snapshot));
    } catch {
      return parsePrefs(null);
    }
  }, [snapshot]);
  const update = useCallback(
    (next: (current: NotificationPrefs) => NotificationPrefs) => {
      writePrefs(scope, next(readPrefs(scope)));
      listeners.forEach((l) => l());
    },
    [scope],
  );
  return { prefs, ready, update };
}
