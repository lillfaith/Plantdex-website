'use client';

import { useSyncExternalStore } from 'react';
import { returnToFrom, targetFrom } from '@/lib/return-to';

const subscribe = () => () => {};

/**
 * The validated returnTo from the current URL, read client-side only (null on the server and
 * during hydration). Never stored: it lives in the URL, so it cannot cross accounts.
 */
export function useReturnTo(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => returnToFrom(window.location.search),
    () => null,
  );
}

/** The validated, display-only `target` herb id from the URL (null on the server). Never stored. */
export function useTarget(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => targetFrom(window.location.search),
    () => null,
  );
}

/** `?mode=signin|create` from the URL, so a refresh mid-flow keeps the form the player chose. */
export function useAuthModeParam(): 'signin' | 'create' | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      const m = new URLSearchParams(window.location.search).get('mode');
      return m === 'signin' || m === 'create' ? m : null;
    },
    () => null,
  );
}
