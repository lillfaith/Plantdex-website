import { createClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { isEmailRateLimit } from '../src/lib/auth-email-limits';

/**
 * REPEATABLE AUTH-EMAIL CHECK AGAINST A LOCAL SUPABASE AND MAILPIT. Not part of `npm test` (it needs `supabase start`, i.e. Docker) and not run in CI.
 *
 *   supabase start                       # Mailpit is at http://127.0.0.1:54324
 *   LOCAL_SUPABASE_ANON_KEY=<anon key from `supabase status`> npm run verify:auth-local
 *
 * It refuses any URL that is not a loopback address, so it can never send a real email or touch TEST or production. It needs `enable_confirmations = true`
 * in the local `config.toml` (see docs/auth-email-upgrade.md) and walks the same path a player takes: sign up, one email, a resend inside the minute is
 * refused, sign-in before confirming is refused with no email, confirm from the link in the inbox, sign in and out and in again with NO new email, then
 * password reset (one email, a repeat refused) and a new password set from the recovery link.
 */
const URL_ = process.env.LOCAL_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const KEY = process.env.LOCAL_SUPABASE_ANON_KEY ?? '';
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';

const isLoopback = (u: string) => /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?(\/|$)/.test(u);

interface Summary { ID: string; Subject: string; To: { Address: string }[] }

async function inbox(to: string): Promise<Summary[]> {
  const res = await fetch(`${MAILPIT}/api/v1/messages`);
  const body = (await res.json()) as { messages?: Summary[] };
  return (body.messages ?? []).filter((m) => m.To.some((t) => t.Address.toLowerCase() === to.toLowerCase()));
}

async function waitFor(to: string, count: number): Promise<Summary[]> {
  for (let i = 0; i < 30; i += 1) {
    const mail = await inbox(to);
    if (mail.length >= count) return mail;
    await new Promise((r) => setTimeout(r, 500));
  }
  return inbox(to);
}

/** The first Supabase verify link in a message (confirmation or recovery). */
async function linkIn(id: string): Promise<string> {
  const res = await fetch(`${MAILPIT}/api/v1/message/${id}`);
  const body = (await res.json()) as { HTML?: string; Text?: string };
  const text = `${body.HTML ?? ''} ${body.Text ?? ''}`;
  const match = text.match(/https?:\/\/[^\s"'<>]*\/auth\/v1\/verify\?[^\s"'<>]+/);
  if (!match) throw new Error('no verify link in the message');
  return match[0].replace(/&amp;/g, '&');
}

describe('auth email, locally', () => {
  const email = `player${Date.now()}@example.test`;
  const password = 'correct horse battery';
  const nextPassword = 'another horse battery';
  const client = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  let supabase = client();

  beforeAll(() => {
    expect(isLoopback(URL_), 'LOCAL_SUPABASE_URL must be a loopback address').toBe(true);
    expect(isLoopback(MAILPIT), 'MAILPIT_URL must be a loopback address').toBe(true);
    expect(KEY, 'set LOCAL_SUPABASE_ANON_KEY from `supabase status`').not.toBe('');
    supabase = client();
  });

  it('sign-up sends exactly one confirmation email and signs nobody in', async () => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    expect(error).toBeNull();
    expect(data.session).toBeNull();
    const mail = await waitFor(email, 1);
    expect(mail).toHaveLength(1);
    expect(mail[0]!.Subject.toLowerCase()).toContain('confirm');
  });

  it('a resend inside the minute is refused and sends nothing', async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    expect(isEmailRateLimit(error)).toBe(true);
    expect(await inbox(email)).toHaveLength(1);
  });

  it('signing in before confirming is refused and sends nothing', async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    expect(error?.message.toLowerCase()).toContain('not confirmed');
    expect(await inbox(email)).toHaveLength(1);
  });

  it('the link in the inbox confirms the account', async () => {
    const [message] = await inbox(email);
    const res = await fetch(await linkIn(message!.ID), { redirect: 'manual' });
    expect([301, 302, 303, 307, 308]).toContain(res.status);
    expect(res.headers.get('location') ?? '').toMatch(/access_token=|#/);
  });

  it('then signing in, out and in again sends NO new email', async () => {
    const first = await supabase.auth.signInWithPassword({ email, password });
    expect(first.error).toBeNull();
    expect(first.data.session).not.toBeNull();
    await supabase.auth.signOut();
    const again = await supabase.auth.signInWithPassword({ email, password });
    expect(again.error).toBeNull();
    expect(await inbox(email)).toHaveLength(1);
  });

  it('password reset sends one email and a repeat inside the minute is refused', async () => {
    const first = await supabase.auth.resetPasswordForEmail(email);
    expect(first.error).toBeNull();
    expect(await waitFor(email, 2)).toHaveLength(2);
    const repeat = await supabase.auth.resetPasswordForEmail(email);
    expect(isEmailRateLimit(repeat.error)).toBe(true);
    expect(await inbox(email)).toHaveLength(2);
  });

  it('the recovery link lets the player set a new password, which then signs in, with no further email', async () => {
    const mail = await inbox(email);
    const recovery = mail.find((m) => /reset|recover|password/i.test(m.Subject)) ?? mail[0]!;
    const res = await fetch(await linkIn(recovery.ID), { redirect: 'manual' });
    const hash = new URL(res.headers.get('location') ?? '', URL_).hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    expect(accessToken).toBeTruthy();
    const session = client();
    const set = await session.auth.setSession({ access_token: accessToken!, refresh_token: refreshToken ?? '' });
    expect(set.error).toBeNull();
    expect((await session.auth.updateUser({ password: nextPassword })).error).toBeNull();
    expect((await client().auth.signInWithPassword({ email, password: nextPassword })).error).toBeNull();
    expect(await inbox(email)).toHaveLength(2);
  });
});
