'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { ANONYMOUS_CONSENT_SCOPE } from '@/lib/scan-consent';
import { hasAgreed, isAgreementEnforced, recordAgreement } from '@/lib/scan-agreement';

const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  window.addEventListener('storage', notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', notify);
  };
};
const noopSubscribe = () => () => undefined;

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Whether the player agreed to the current version, for this account (or device, signed out). Inert when not enforced. */
export function useFirstScanAgreement(userId: string | null, consentEnforced: boolean) {
  const scope = userId ?? ANONYMOUS_CONSENT_SCOPE;
  const required = isAgreementEnforced(consentEnforced);
  const stored = useSyncExternalStore(subscribe, () => hasAgreed(storage(), scope), () => false);
  const known = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [sessionAccepted, setSessionAccepted] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);
  const accept = useCallback(() => {
    recordAgreement(storage(), scope);
    setSessionAccepted(scope);
    setDeclined(false);
    listeners.forEach((notify) => notify());
  }, [scope]);
  const decline = useCallback(() => setDeclined(true), []);
  return { required, known: !required || known, accepted: !required || stored || sessionAccepted === scope, declined, accept, decline };
}
