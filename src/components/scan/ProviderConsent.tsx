'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ANONYMOUS_CONSENT_SCOPE,
  CONSENT_COPY,
  CONSENT_PRIVACY_HREF,
  consentBodyFor,
  acknowledge,
  browserConsentStorage,
  hasAcknowledged,
  isConsentEnforced,
} from '@/lib/scan-consent';

/**
 * Whether the player has acknowledged where photos go, for THIS account (or this device, signed
 * out). `required` is false when the flag is off, so callers can ignore the whole feature.
 * `known` is false until the first read, so the screen never flashes a notice at somebody who
 * already accepted.
 */
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  window.addEventListener('storage', notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', notify);
  };
};
const emit = () => listeners.forEach((notify) => notify());
const noopSubscribe = () => () => undefined;

export function useProviderConsent(userId: string | null) {
  const scope = userId ?? ANONYMOUS_CONSENT_SCOPE;
  const required = isConsentEnforced();
  // Server render and the first client render both read "not acknowledged", then the real
  // value arrives, so the static export never hydrates a mismatch.
  const stored = useSyncExternalStore(
    subscribe,
    () => hasAcknowledged(browserConsentStorage(), scope),
    () => false,
  );
  const known = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // A session-only accept covers a storage that refuses writes: the player did accept, and the
  // only cost of the failed write is being asked again next time (the safe direction).
  const [sessionAccepted, setSessionAccepted] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);

  const accept = useCallback(() => {
    acknowledge(browserConsentStorage(), scope);
    setSessionAccepted(scope);
    setDeclined(false);
    emit();
  }, [scope]);

  const decline = useCallback(() => setDeclined(true), []);

  const accepted = !required || stored || sessionAccepted === scope;
  return { required, known: !required || known, accepted, declined, accept, decline, scope };
}

/**
 * The notice itself. Plain markup in existing tokens; the owner designs the final look
 * (`data-ui-placeholder`). Inline rather than a dialog, so it cannot be dismissed by accident
 * and a keyboard user meets it in reading order.
 */
export function ProviderConsent({
  onAccept,
  onDecline,
  declined,
  photoCount,
  onBack,
}: {
  onAccept: () => void;
  onDecline: () => void;
  declined: boolean;
  /** When given, the notice names how many photos would be sent. */
  photoCount?: number;
  /** When given, a Back control returns to the review stage. */
  onBack?: () => void;
}) {
  return (
    <section
      aria-labelledby="scan-consent-heading"
      data-ui-placeholder="provider-consent"
      data-consent-sheet="true"
      className="space-y-3 rounded-3xl border border-violet-500/60 bg-gradient-to-b from-violet-900/80 to-plum-900 p-5 text-violet-100 shadow-[0_0_0_3px_var(--color-plum-950)]"
    >
      <h3
        id="scan-consent-heading"
        className="font-display text-xl leading-snug font-extrabold text-violet-50 [overflow-wrap:anywhere]"
      >
        {CONSENT_COPY.heading}
      </h3>
      <p className="fine-print leading-relaxed text-violet-100">{consentBodyFor(process.env.NEXT_PUBLIC_IDENTIFICATION_PROVIDER)}</p>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {photoCount !== undefined && (
          <span className="font-bold text-violet-50" data-consent-count="true">
            {photoCount} {photoCount === 1 ? 'photo' : 'photos'} will be sent.
          </span>
        )}
        <Link
          href={CONSENT_PRIVACY_HREF}
          className="font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300"
        >
          {CONSENT_COPY.privacyLink}
        </Link>
      </p>
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={onAccept}
          data-consent-primary="true"
          className="min-h-12 rounded-full bg-gradient-to-r from-gold-500 to-pink-accent px-5 text-base font-extrabold text-plum-950 transition-transform active:scale-[0.98]"
        >
          {CONSENT_COPY.accept}
        </button>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onDecline}
            className="min-h-11 rounded-full border border-violet-400/70 px-5 text-sm font-bold text-violet-100 hover:bg-violet-600/30"
          >
            {CONSENT_COPY.decline}
          </button>
          {onBack && (
            <button type="button" onClick={onBack} className="min-h-11 rounded-full px-4 text-sm font-semibold text-violet-200 underline underline-offset-2">
              Back to photos
            </button>
          )}
        </div>
      </div>
      {/* ONLY after the player pressed "Not now". It used to be able to appear before any decision. */}
      {declined && (
        <p role="status" className="text-sm text-violet-300">
          {CONSENT_COPY.declined}
        </p>
      )}
    </section>
  );
}
