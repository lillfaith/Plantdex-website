'use client';

import { useEffect, useState } from 'react';
import { browserCooldownStorage, cooldownRemainingS, type EmailKind } from '@/lib/auth-email-limits';

/** Seconds left before this kind of email may be requested again for this address (ticks once a second while it counts down). */
export function useEmailCooldown(kind: EmailKind, email: string, trigger: unknown): number {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const read = () => cooldownRemainingS(kind, email, Date.now(), browserCooldownStorage());
    setLeft(read());
    const timer = window.setInterval(() => setLeft(read()), 1000);
    return () => window.clearInterval(timer);
  }, [kind, email, trigger]);
  return left;
}
