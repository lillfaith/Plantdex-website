'use client';

import { useSyncExternalStore } from 'react';
import { returnToFrom } from '@/lib/return-to';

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
