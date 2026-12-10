import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  WELCOME_CANCEL_GRACE_MS,
  homeNormalisedPath,
  honourWelcomeCancel,
  isWelcomeRoute,
  shouldShowWelcome,
  welcomeHeadScript,
} from './first-run';

/*
 * THE iOS APP STARTS AT `capacitor://localhost`, AND ITS PATH IS "".
 *
 * `capacitor:` is not a special scheme, so the URL standard gives that address an empty path, and
 * Next's `usePathname()` returns it unchanged. The welcome treated "" as "not Home" and never opened
 * on a first launch of the native app, while every browser (an http origin, path "/") was fine.
 * These tests pin the native start and the Home navigation that follows it.
 */

const newPlayer = { ready: true, discoveredCount: 0, seen: false } as const;

describe('native startup', () => {
  it('reads the URL standard the way the WebView does', () => {
    expect(new URL('capacitor://localhost').pathname).toBe('');
    expect(new URL('', 'capacitor://localhost').pathname).toBe('');
  });

  it('treats the empty start path, and /index.html, as Home', () => {
    expect(homeNormalisedPath('')).toBe('/');
    expect(homeNormalisedPath('/index.html')).toBe('/');
    expect(isWelcomeRoute('')).toBe(true);
    expect(isWelcomeRoute('/index.html')).toBe(true);
  });

  it('still keeps a missing route closed', () => {
    expect(isWelcomeRoute(null)).toBe(false);
    expect(isWelcomeRoute(undefined)).toBe(false);
  });

  it('opens the welcome for a new player on the native start page', () => {
    expect(shouldShowWelcome({ ...newPlayer, pathname: '' })).toBe(true);
  });

  it('does not open for a returning player or a dismissed welcome on that page', () => {
    expect(shouldShowWelcome({ ...newPlayer, discoveredCount: 1, pathname: '' })).toBe(false);
    expect(shouldShowWelcome({ ...newPlayer, seen: true, pathname: '' })).toBe(false);
    expect(shouldShowWelcome({ ...newPlayer, ready: false, pathname: '' })).toBe(false);
  });
});

describe('subsequent Home navigation', () => {
  it('follows the launch, another tab, then Home', () => {
    const journey = ['', '/herbdex', '/herbdex/', '/', '/garden/', '/'];
    expect(journey.map((pathname) => shouldShowWelcome({ ...newPlayer, pathname }))).toEqual([
      true,
      false,
      false,
      true,
      false,
      true,
    ]);
  });

  it('stays closed on every other tab exactly as before', () => {
    for (const route of ['/herbdex', '/scan', '/garden', '/profile', '/journal', '/leaderboard', '/start', '/account']) {
      expect(isWelcomeRoute(route), route).toBe(false);
    }
  });
});

describe('the first-frame cover on the native start page', () => {
  const saved = { document: globalThis.document, location: globalThis.location, localStorage: globalThis.localStorage };
  afterEach(() => Object.assign(globalThis, saved));

  function run(pathname: string) {
    const attrs: Record<string, string> = {};
    Object.assign(globalThis, {
      document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
      location: { pathname },
      localStorage: { length: 0, key: () => null, getItem: () => null },
    });
    new Function(welcomeHeadScript(''))();
    return attrs['data-welcome'];
  }

  it('is pending on "", "/" and "/index.html", and seen elsewhere', () => {
    expect(run('')).toBe('pending');
    expect(run('/')).toBe('pending');
    expect(run('/index.html')).toBe('pending');
    expect(run('/herbdex/')).toBe('seen');
  });
});

describe('a cancel nobody asked for', () => {
  it('is refused before the dialog has opened and during the launch grace', () => {
    expect(honourWelcomeCancel(null, 10_000)).toBe(false);
    expect(honourWelcomeCancel(10_000, 10_000)).toBe(false);
    expect(honourWelcomeCancel(10_000, 10_000 + WELCOME_CANCEL_GRACE_MS - 1)).toBe(false);
  });

  it('is honoured afterwards, so Escape still dismisses and records it', () => {
    expect(honourWelcomeCancel(10_000, 10_000 + WELCOME_CANCEL_GRACE_MS)).toBe(true);
  });
});

describe('the dialog wiring', () => {
  const WELCOME = readFileSync(join(process.cwd(), 'src/components/start/WelcomeIntro.tsx'), 'utf8');

  it('opens with showModal and falls back to a plain open attribute if the WebView refuses', () => {
    expect(WELCOME).toMatch(/try\s*\{\s*node\.showModal\(\);/);
    expect(WELCOME).toContain("node.setAttribute('open', '')");
  });

  it('consults the launch grace before a cancel can mark the welcome seen', () => {
    const onCancel = WELCOME.slice(WELCOME.indexOf('onCancel='), WELCOME.indexOf('onClose='));
    expect(onCancel).toContain('honourWelcomeCancel(');
    expect(onCancel.indexOf('honourWelcomeCancel(')).toBeLessThan(onCancel.indexOf("dismiss('escape')"));
  });

  it('keeps the diagnostic strip behind an explicit build flag', () => {
    expect(readFileSync(join(process.cwd(), 'src/lib/first-run.ts'), 'utf8')).toContain("process.env.NEXT_PUBLIC_WELCOME_DEBUG === 'on'");
    expect(WELCOME).toMatch(/if \(!WELCOME_DEBUG_ON \|\| !mounted\) return \{ \.\.\.api, panel: null \}/);
  });
});

describe('the diagnostic names exactly one blocking condition', () => {
  it('reports each gate in order, and null when the welcome should open', async () => {
    const { welcomeBlocker } = await import('./first-run');
    expect(welcomeBlocker({ ...newPlayer, ready: false, pathname: '/' })).toMatch(/not loaded/);
    expect(welcomeBlocker({ ...newPlayer, seen: true, pathname: '/' })).toMatch(/marked seen/);
    expect(welcomeBlocker({ ...newPlayer, discoveredCount: 2, pathname: '/' })).toMatch(/not empty/);
    expect(welcomeBlocker({ ...newPlayer, pathname: '/herbdex' })).toMatch(/route is not Home/);
    expect(welcomeBlocker({ ...newPlayer, pathname: '' })).toBeNull();
    expect(welcomeBlocker({ ...newPlayer, pathname: '/' })).toBeNull();
  });

  it('writes nothing in a normal build', async () => {
    const { welcomeDebugLog, readWelcomeDebugLog, WELCOME_DEBUG_ON } = await import('./first-run');
    expect(WELCOME_DEBUG_ON).toBe(false);
    const writes: string[] = [];
    const saved = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { localStorage: { setItem: (k: string) => writes.push(k), getItem: () => null } };
    welcomeDebugLog('x');
    expect(writes).toEqual([]);
    expect(readWelcomeDebugLog()).toEqual([]);
    (globalThis as { window?: unknown }).window = saved;
  });
});
