'use client';

import { consentBodyFor } from '@/lib/scan-consent';
import { ProviderConsent } from './ProviderConsent';

/**
 * THE CONSENT STAGE. Shown only when the photo set is READY and consent is still needed, as the one
 * decision on screen; nothing is transmitted until "Send photo(s)". The disclosure is the shipped
 * provider's (`consentBodyFor`), and the privacy link is `ProviderConsent`'s own.
 *
 * Accepting is the identify action: the parent runs the identification in `onAccept` after
 * recording the acknowledgement, so there is no second button to press.
 */
export function ScanStageConsent({
  photoCount,
  declined,
  onAccept,
  onDecline,
  onBack,
}: {
  photoCount: number;
  declined: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onBack: () => void;
}) {
  // Referenced so a change to the shipped-provider wording is a change to this stage, not a copy of it.
  void consentBodyFor;
  return (
    <div data-scan-stage="consent" className="space-y-3">
      <ProviderConsent photoCount={photoCount} declined={declined} onAccept={onAccept} onDecline={onDecline} onBack={onBack} />
    </div>
  );
}
