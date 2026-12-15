import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  addressHash,
  cooldownRemainingS,
  COOLDOWN_STORAGE_KEY,
  EMAIL_COOLDOWN_S,
  isEmailRateLimit,
  startCooldown,
  type CooldownStorage,
} from './auth-email-limits';
import { configuredEmailLinkOrigin } from './auth-redirect';

function fake(): CooldownStorage & { raw: () => string | null } {
  const map = new Map<string, string>();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), raw: () => map.get(COOLDOWN_STORAGE_KEY) ?? null };
}

describe('the auth email cooldown', () => {
  it('lets a first email go, then holds the same address for a minute and counts down', () => {
    const storage = fake();
    expect(cooldownRemainingS('confirm', 'a@b.co', 1_000, storage)).toBe(0);
    startCooldown('confirm', 'a@b.co', 1_000, storage);
    expect(cooldownRemainingS('confirm', 'a@b.co', 1_000, storage)).toBe(EMAIL_COOLDOWN_S);
    expect(cooldownRemainingS('confirm', 'a@b.co', 31_000, storage)).toBe(30);
    expect(cooldownRemainingS('confirm', 'a@b.co', 1_000 + EMAIL_COOLDOWN_S * 1000, storage)).toBe(0);
  });

  it('is per address (case and spaces ignored) and per kind: confirmation and recovery do not block each other', () => {
    const storage = fake();
    startCooldown('confirm', 'Player@Example.com ', 0, storage);
    expect(cooldownRemainingS('confirm', 'player@example.com', 0, storage)).toBe(EMAIL_COOLDOWN_S);
    expect(cooldownRemainingS('confirm', 'other@example.com', 0, storage)).toBe(0);
    expect(cooldownRemainingS('recovery', 'player@example.com', 0, storage)).toBe(0);
  });

  it('never stores the address, only a hash of it', () => {
    const storage = fake();
    startCooldown('recovery', 'player@example.com', 5, storage);
    expect(storage.raw()).not.toContain('player');
    expect(storage.raw()).toContain(addressHash('player@example.com'));
  });

  it('survives a storage that is missing, blocked or corrupt, and a clock that moved backwards', () => {
    expect(cooldownRemainingS('confirm', 'a@b.co', 0, null)).toBe(0);
    expect(() => startCooldown('confirm', 'a@b.co', 0, null)).not.toThrow();
    const bad: CooldownStorage = { getItem: () => '{not json', setItem: () => { throw new Error('quota'); } };
    expect(cooldownRemainingS('confirm', 'a@b.co', 0, bad)).toBe(0);
    expect(() => startCooldown('confirm', 'a@b.co', 0, bad)).not.toThrow();
    const storage = fake();
    startCooldown('confirm', 'a@b.co', 1_000_000, storage);
    expect(cooldownRemainingS('confirm', 'a@b.co', 0, storage)).toBe(EMAIL_COOLDOWN_S);
  });
});

describe('telling a rate limit from every other refusal', () => {
  it('recognises Supabase\'s codes, its 429 and both wordings', () => {
    expect(isEmailRateLimit({ code: 'over_email_send_rate_limit', message: 'x' })).toBe(true);
    expect(isEmailRateLimit({ status: 429, message: 'x' })).toBe(true);
    expect(isEmailRateLimit({ message: 'email rate limit exceeded' })).toBe(true);
    expect(isEmailRateLimit({ message: 'For security purposes, you can only request this after 41 seconds. You can only request this once every 60 seconds' })).toBe(true);
  });
  it('does not mistake a bad password, an unconfirmed address or a bounce for a rate limit', () => {
    expect(isEmailRateLimit({ message: 'Invalid login credentials', status: 400 })).toBe(false);
    expect(isEmailRateLimit({ message: 'Email not confirmed', code: 'email_not_confirmed' })).toBe(false);
    expect(isEmailRateLimit({ message: 'Error sending confirmation email', status: 500 })).toBe(false);
    expect(isEmailRateLimit(null)).toBe(false);
  });
});

describe('every auth email goes through the guard, and sign-in sends nothing', () => {
  const provider = readFileSync('src/state/AuthProvider.tsx', 'utf8');
  it('wraps sign-up, resend and recovery in guardedEmail, and sign-in calls only signInWithPassword', () => {
    expect(provider.match(/guardedEmail\(/g)?.length).toBe(3);
    expect(provider).toMatch(/guardedEmail\('confirm', email, \(\) =>\s*supabase!\.auth\.signUp/);
    expect(provider).toMatch(/guardedEmail\('confirm', email, \(\) =>\s*supabase!\.auth\.resend/);
    expect(provider).toMatch(/guardedEmail\('recovery', email, \(\) =>\s*supabase!\.auth\.resetPasswordForEmail/);
    const signIn = provider.slice(provider.indexOf('async signIn('), provider.indexOf('async signOut('));
    expect(signIn).toContain('signInWithPassword');
    expect(signIn).not.toMatch(/resend|resetPasswordForEmail|signInWithOtp|signUp/);
  });
  it('keeps the session on the device and refreshes it, so a verified player is not asked for email again', () => {
    const client = readFileSync('src/lib/supabase-client.ts', 'utf8');
    expect(client).toMatch(/persistSession: true/);
    expect(client).toMatch(/autoRefreshToken: true/);
    expect(client).toMatch(/detectSessionInUrl: true/);
  });
  it('never uses a magic link or one-time code for everyday sign-in', () => {
    for (const file of ['src/state/AuthProvider.tsx', 'src/components/auth/AuthForms.tsx']) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/signInWithOtp|verifyOtp/);
    }
  });
  it('offers a resend with a visible cooldown on every form that can send', () => {
    const forms = readFileSync('src/components/auth/AuthForms.tsx', 'utf8');
    expect(forms.match(/useEmailCooldown\(/g)?.length).toBe(3);
    expect(forms).toContain('Resend available in');
    expect(forms).toContain('Send again in');
  });
});

describe('a TEST iPhone build can point its email links at a TEST site', () => {
  it('accepts only a bare https origin', () => {
    expect(configuredEmailLinkOrigin('https://test.example.com/')).toBe('https://test.example.com');
    expect(configuredEmailLinkOrigin('http://test.example.com')).toBeNull();
    expect(configuredEmailLinkOrigin('https://test.example.com/path')).toBeNull();
    expect(configuredEmailLinkOrigin('capacitor://localhost')).toBeNull();
    expect(configuredEmailLinkOrigin(undefined)).toBeNull();
  });
});
