import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decideConfirm, LINE_SIGNED_OUT } from './scan-receipt';
import {
  RETURN_TO_MAX_LENGTH,
  returnToFrom,
  sanitizeReturnTo,
  targetFrom,
  validTarget,
  withReturnTo,
} from './return-to';

const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('sanitizeReturnTo', () => {
  it.each([
    ['/scan', '/scan/'],
    ['/scan/', '/scan/'],
    ['/garden/', '/garden/'],
    ['/quests', '/quests/'],
    ['/herbdex', '/herbdex/'],
    ['/herbdex/taraxacum-officinale', '/herbdex/taraxacum-officinale/'],
    ['/herbdex/research/', '/herbdex/research/'],
  ])('accepts %s', (raw, out) => expect(sanitizeReturnTo(raw)).toBe(out));

  it.each([
    'https://evil.example/scan',
    'http://evil.example',
    '//evil.example/scan',
    '///evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    '/scan\\..\\x',
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'capacitor://localhost/scan',
    'data:text/html,x',
    '/%2f%2fevil.example',
    '/%5cevil',
    '/scan/%2e%2e/account',
    '/scan/../account',
    '/scan/./',
    '/herbdex/../account',
    '/account',
    '/account/reset',
    '/shop',
    '/scan?x=1',
    '/scan#frag',
    '/scan\n',
    '/scan ',
    ' /scan',
    'scan',
    '',
    '/herbdex/not-a-real-plant',
    '/herbdex/taraxacum-officinale/extra',
    '/scan//',
    `/${'a'.repeat(RETURN_TO_MAX_LENGTH)}`,
  ])('rejects %j', (raw) => expect(sanitizeReturnTo(raw)).toBeNull());

  it('rejects non-strings', () => {
    expect(sanitizeReturnTo(null)).toBeNull();
    expect(sanitizeReturnTo(undefined)).toBeNull();
    expect(sanitizeReturnTo(42)).toBeNull();
  });
});

describe('params and builders', () => {
  it('reads from a string or URLSearchParams', () => {
    expect(returnToFrom('?returnTo=%2Fscan%2F')).toBe('/scan/');
  });
  it('reads a decoded value', () => {
    expect(returnToFrom(new URLSearchParams({ returnTo: '/scan/' }))).toBe('/scan/');
    expect(returnToFrom(new URLSearchParams({ returnTo: 'https://x.y' }))).toBeNull();
    expect(returnToFrom(null)).toBeNull();
  });
  it('withReturnTo round-trips and refuses bad values', () => {
    const url = withReturnTo('/account/', '/scan/', 'taraxacum-officinale');
    const q = new URLSearchParams(url.split('?')[1]);
    expect(returnToFrom(q)).toBe('/scan/');
    expect(targetFrom(q)).toBe('taraxacum-officinale');
    expect(withReturnTo('/account/', 'https://evil.example')).toBe('/account/');
    expect(withReturnTo('/account/', null)).toBe('/account/');
    expect(withReturnTo('/account/', '/scan/', 'made-up-plant')).toBe('/account/?returnTo=%2Fscan%2F');
  });
  it('a target must be an approved catalogue id', () => {
    expect(validTarget('taraxacum-officinale')).toBe('taraxacum-officinale');
    expect(validTarget('../x')).toBeNull();
    expect(validTarget('nope')).toBeNull();
  });
});

describe('boundaries', () => {
  it('the tracked target never reaches the identify request or claim logic', () => {
    for (const f of ['./scans.ts', './scan-receipt.ts', './scan-capture-session.ts', './observation-capture-receipt.ts']) {
      let text = '';
      try {
        text = src(f);
      } catch {
        continue;
      }
      expect(text, f).not.toMatch(/return-to|returnTo|trackedTarget/);
    }
    const edge = src('../../supabase/functions/identify-plant/index.ts');
    expect(edge).not.toMatch(/returnTo|trackedTarget/);
  });

  it('return-to is pure: no store, reducer, progression or storage', () => {
    const code = src('./return-to.ts').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/localStorage|sessionStorage/);
    expect([...code.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['./catalogue']);
  });

  it('a signed-out scan stays blocked: returning from sign-in does not credit it', () => {
    const d = decideConfirm({
      channel: 'collect',
      signedIn: false,
      wasHeld: false,
      receipt: undefined,
      claim: null,
    });
    expect(d.allow).toBe(false);
    expect(d.line).toBe(LINE_SIGNED_OUT);
    // Landing on the target is navigation only: no reducer call in the module that does it.
    expect(src('./auth-redirect.ts')).not.toMatch(/discover|herbdex-reducer/);
  });
});

describe('account flow wiring', () => {
  const page = src('../app/account/page.tsx');
  it('reads returnTo from the URL once and never stores it', () => {
    expect(page).toMatch(/useReturnTo\(\)/);
    expect(page).not.toMatch(/localStorage|sessionStorage/);
  });
  it('passes it to sign-up and reset, and only navigates (no reducer or discovery)', () => {
    // The page hands returnTo to AuthEntry, which passes it to every form it renders.
    const forms = src('../components/auth/AuthForms.tsx');
    expect(page).toMatch(/<AuthEntry returnTo=\{returnTo\}/);
    expect(forms).toMatch(/<SignUpForm returnTo=\{returnTo\}/);
    expect(forms).toMatch(/<ForgotPasswordForm[\s\S]*?returnTo=\{returnTo\}/);
    expect(page).not.toMatch(/discover\(|herbdex-reducer|useHerbdex/);
  });
});
