import { useSyncExternalStore } from 'react';

/**
 * "YOUR ACCOUNT IS WAITING FOR EMAIL CONFIRMATION", REMEMBERED ON THIS DEVICE.
 *
 * Creating an account does not sign anybody in while Supabase waits for the confirmation link. The
 * account page said so, once, and every other page then said only "Sign in to collect", which reads
 * as a failed sign-in. This flag lets those pages say why. It holds a single 'yes' (no email, no id),
 * is set only when sign-up reports `needsConfirmation`, and is cleared by the first real sign-in.
 */
export const PENDING_CONFIRMATION_KEY = 'plantdex.pending-confirmation.v1';

const listeners = new Set<() => void>();

function read(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PENDING_CONFIRMATION_KEY) === 'yes';
  } catch {
    return false;
  }
}

function write(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(PENDING_CONFIRMATION_KEY, 'yes');
    else window.localStorage.removeItem(PENDING_CONFIRMATION_KEY);
  } catch {
    /* a blocked store only loses the hint */
  }
  for (const listener of listeners) listener();
}

export function markPendingConfirmation(): void {
  write(true);
}

export function clearPendingConfirmation(): void {
  if (read()) write(false);
}

export function usePendingConfirmation(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => false,
  );
}

/** The one sentence every "Sign in to collect" place adds while the flag is set. */
export const PENDING_CONFIRMATION_NOTE =
  'Your account is waiting for email confirmation. Open the link we emailed you, then sign in here with the same email and password.';

/** Supabase's wording for a sign-in before the link was opened. */
export function isUnconfirmedEmailError(message: string | null | undefined): boolean {
  return /email not confirmed/i.test(message ?? '');
}

export const UNCONFIRMED_SIGN_IN_MESSAGE =
  'This email is not confirmed yet. Open the link we emailed you (check spam too), then sign in again.';
