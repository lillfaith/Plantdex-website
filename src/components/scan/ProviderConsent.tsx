'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ANONYMOUS_CONSENT_SCOPE,
  CONSENT_PRIVACY_HREF,
  consentBodyFor,
  acknowledge,
  browserConsentStorage,
  hasAcknowledged,
  isConsentEnforced,
} from '@/lib/scan-consent';
import { idLocationHintConsentSentence } from '@/lib/id-location-hint';
import { useHomeArea } from '@/state/useHomeArea';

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
 * THE SEND SHEET: one centred sheet over the photos. It names who receives the images and why (the shipped provider's own wording), links the privacy policy,
 * and puts an UNCHECKED terms checkbox above Send. Send is disabled until it is ticked, and the explicit Send tap is what starts the upload; Back closes the
 * sheet and leaves the selections where they were (the photo slots stay mounted underneath).
 */
export function ProviderConsent({
  onAccept,
  photoCount,
  onBack,
}: {
  onAccept: () => void;
  onDecline?: () => void;
  declined?: boolean;
  /** How many photos would be sent. */
  photoCount: number;
  /** Closes the sheet; the photos stay selected. */
  onBack: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const noun = photoCount === 1 ? 'photo' : 'photos';
  const { area } = useHomeArea();
  const hintSentence = idLocationHintConsentSentence(area?.lat !== undefined && area?.lon !== undefined);
  return (
    <div className="scan-sheet-backdrop" data-consent-sheet="true">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-consent-heading"
        data-ui-placeholder="provider-consent"
        className="scan-sheet"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onBack();
        }}
      >
        <h3 id="scan-consent-heading" data-consent-count="true">
          Send {photoCount} {noun}?
        </h3>
        <p className="scan-sheet__body">{consentBodyFor(process.env.NEXT_PUBLIC_IDENTIFICATION_PROVIDER)}</p>
        {hintSentence && <p className="scan-sheet__body" data-consent-location-hint="true">{hintSentence}</p>}
        <p>
          <Link href={CONSENT_PRIVACY_HREF} className="scan-sheet__link">
            Privacy Policy
          </Link>
        </p>
        <label className="scan-sheet__check">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} data-consent-terms="true" />
          <span>
            I agree to the{' '}
            <Link href="/terms" className="scan-sheet__link">
              Terms of Service
            </Link>
          </span>
        </label>
        <button type="button" disabled={!agreed} onClick={onAccept} data-consent-primary="true" className="scan-cta">
          Send {noun}
        </button>
        <button type="button" onClick={onBack} className="scan-sheet__back">
          Back to photos
        </button>
      </section>
    </div>
  );
}
