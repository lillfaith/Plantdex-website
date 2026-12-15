'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { browserCooldownStorage, cooldownRemainingS, type EmailKind } from '@/lib/auth-email-limits';

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 1000);
  return () => window.clearInterval(timer);
};

/**
 * Seconds left before this kind of email may be requested again for this address. Read from the device's own record every second (and on every render),
 * so it counts down on screen, survives a reload, and is 0 on the server and during hydration.
 */
export function useEmailCooldown(kind: EmailKind, email: string): number {
  const read = useCallback(() => cooldownRemainingS(kind, email, Date.now(), browserCooldownStorage()), [kind, email]);
  return useSyncExternalStore(subscribe, read, () => 0);
}
