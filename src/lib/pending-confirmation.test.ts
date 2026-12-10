import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isUnconfirmedEmailError, PENDING_CONFIRMATION_KEY, PENDING_CONFIRMATION_NOTE } from './pending-confirmation';

/*
 * A NEW ACCOUNT IS NOT SIGNED IN UNTIL ITS EMAIL IS CONFIRMED, AND THE APP MUST SAY SO WHERE IT SAYS
 * "SIGN IN TO COLLECT". Found on a physical iPhone: a player created an account, went to Scan, and
 * read "Sign in to collect" with no hint that the account was waiting on the emailed link.
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('pending email confirmation', () => {
  it('recognises Supabase’s unconfirmed-email sign-in error and nothing else', () => {
    expect(isUnconfirmedEmailError('Email not confirmed')).toBe(true);
    expect(isUnconfirmedEmailError('Invalid login credentials')).toBe(false);
    expect(isUnconfirmedEmailError(null)).toBe(false);
  });

  it('is set only when sign-up needs confirmation, and cleared by a real sign-in', () => {
    const auth = read('src/state/AuthProvider.tsx');
    expect(auth).toMatch(/if \(!error && data\.session === null\) markPendingConfirmation\(\);/);
    expect(auth).toMatch(/if \(next\?\.user\) clearPendingConfirmation\(\);/);
  });

  it('stores a flag, never the email address', () => {
    const lib = read('src/lib/pending-confirmation.ts');
    expect(PENDING_CONFIRMATION_KEY.startsWith('plantdex.')).toBe(true); // swept by account deletion
    expect(lib).toContain("setItem(PENDING_CONFIRMATION_KEY, 'yes')");
    expect(lib).not.toMatch(/setItem\([^)]*email/i);
  });

  it('is said on both "Sign in to collect" surfaces and offers a resend on the sign-in form', () => {
    expect(read('src/components/scan/ScanCollectGate.tsx').match(/PENDING_CONFIRMATION_NOTE/g)?.length).toBeGreaterThanOrEqual(3);
    expect(read('src/components/herbdex/FirstTimeHome.tsx')).toContain('PENDING_CONFIRMATION_NOTE');
    const forms = read('src/components/auth/AuthForms.tsx');
    expect(forms).toContain('UNCONFIRMED_SIGN_IN_MESSAGE');
    expect(forms).toContain('Resend the link');
    expect(PENDING_CONFIRMATION_NOTE).toMatch(/then sign in/);
  });
});
