'use client';

import { useState } from 'react';
import { useAuth } from '@/state/AuthProvider';

/**
 * Shown while a signed-in account's email is still unconfirmed. Using the app is not blocked; this
 * only says that a confirmation link was sent and offers to send it again. Nothing when confirmed.
 */
export function UnconfirmedEmailNote() {
  const { user, resendConfirmation } = useAuth();
  const [sent, setSent] = useState(false);
  if (!user?.email || user.email_confirmed_at) return null;
  return (
    <p role="status" data-unconfirmed-email className="mt-2 text-xs text-gold-300">
      We sent a confirmation link to {user.email}. You can keep using Plantdex while it waits.{' '}
      {sent ? (
        'Sent again.'
      ) : (
        <button
          type="button"
          className="font-semibold underline underline-offset-2"
          onClick={() => void resendConfirmation(user.email!).then((r) => !r.error && setSent(true))}
        >
          Send it again
        </button>
      )}
    </p>
  );
}
