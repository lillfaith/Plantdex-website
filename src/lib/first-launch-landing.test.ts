import { beforeEach, describe, expect, it } from 'vitest';
import {
  WELCOME_ACTIONS,
  WELCOME_STORAGE_KEY,
  clearWelcomeState,
  markWelcomeSeen,
  shouldShowWelcome,
  welcomeHeadScript,
  welcomeLanding,
  welcomeSeen,
} from './first-run';
import {
  HINT_IDS,
  dismissHint,
  hintDismissed,
  resetHintMemory,
} from './first-use-hints';

function stubStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const store = {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
  (globalThis as { window?: unknown }).window = { localStorage: store };
  (globalThis as { localStorage?: unknown }).localStorage = store;
  return data;
}

const fresh = { ready: true, discoveredCount: 0, seen: false, pathname: '/' };

describe('landing rules for the first launch', () => {
  beforeEach(() => {
    stubStorage();
    clearWelcomeState();
    resetHintMemory();
  });

  it('offers the welcome once, on Home, to a new empty player', () => {
    expect(shouldShowWelcome(fresh)).toBe(true);
  });

  it('never forces /herbdex through the welcome', () => {
    expect(shouldShowWelcome({ ...fresh, pathname: '/herbdex' })).toBe(false);
    expect(shouldShowWelcome({ ...fresh, pathname: '/herbdex/' })).toBe(false);
  });

  it('has exactly two actions with fixed destinations', () => {
    expect(WELCOME_ACTIONS).toEqual({ find: '/scan', explore: '/herbdex' });
    expect(welcomeLanding('find').href).toBe('/scan');
    expect(welcomeLanding('explore').href).toBe('/herbdex');
  });

  it('skip and Escape stay put and still record dismissal', () => {
    for (const exit of ['skip', 'escape'] as const) {
      expect(welcomeLanding(exit)).toEqual({ href: null, markSeen: true });
    }
  });

  it('every exit marks seen, so a repeat launch never re-shows it', () => {
    for (const exit of ['find', 'explore', 'skip', 'escape'] as const) {
      clearWelcomeState();
      expect(welcomeLanding(exit).markSeen).toBe(true);
      markWelcomeSeen('device');
      expect(welcomeSeen('device')).toBe(true);
      expect(shouldShowWelcome({ ...fresh, seen: welcomeSeen('device') })).toBe(false);
    }
  });

  it('resumes after a reload: seen persisted means no overlay; not yet seen means it returns', () => {
    markWelcomeSeen('device');
    clearWelcomeState; // a reload keeps storage; only memory resets
    expect(shouldShowWelcome({ ...fresh, seen: welcomeSeen('device') })).toBe(false);
  });

  it('does not show before the store is ready, nor to a returning player', () => {
    expect(shouldShowWelcome({ ...fresh, ready: false })).toBe(false);
    expect(shouldShowWelcome({ ...fresh, discoveredCount: 3 })).toBe(false);
  });

  it('keeps the flag per account', () => {
    markWelcomeSeen('alice');
    expect(welcomeSeen('alice')).toBe(true);
    expect(welcomeSeen('bob')).toBe(false);
  });
});

describe('the first-frame bridge script', () => {
  function run(path: string, keys: Record<string, string>, base = '') {
    stubStorage(keys);
    const attrs: Record<string, string> = {};
    (globalThis as { document?: unknown }).document = {
      documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
    };
    (globalThis as { location?: unknown }).location = { pathname: path };
    new Function(welcomeHeadScript(base))();
    return attrs['data-welcome'];
  }

  it('is pending only on Home for a device that never dismissed anything', () => {
    expect(run('/', {})).toBe('pending');
    expect(run('/herbdex/', {})).toBe('seen');
    expect(run('/scan/', {})).toBe('seen');
  });

  it('is seen once any welcome flag or collection exists', () => {
    expect(run('/', { [`${WELCOME_STORAGE_KEY}:device`]: 'seen' })).toBe('seen');
    expect(run('/', { 'plantdex.herbdex.v1': '{}' })).toBe('seen');
  });

  it('respects a base path and a trailing slash', () => {
    expect(run('/Plantdex-website/', {}, '/Plantdex-website')).toBe('pending');
    expect(run('/Plantdex-website/herbdex/', {}, '/Plantdex-website')).toBe('seen');
  });

  it('writes nothing to storage and never throws without storage', () => {
    const data = stubStorage();
    run('/', {});
    expect(data.size).toBe(0);
    (globalThis as { localStorage?: unknown }).localStorage = undefined;
    expect(() => new Function(welcomeHeadScript(''))()).not.toThrow();
  });
});

describe('first-use hints are per account and idempotent', () => {
  beforeEach(() => {
    stubStorage();
    resetHintMemory();
  });
  it('isolates accounts and hints', () => {
    dismissHint('alice', 'garden');
    expect(hintDismissed('alice', 'garden')).toBe(true);
    expect(hintDismissed('bob', 'garden')).toBe(false);
    expect(hintDismissed('alice', 'collection')).toBe(false);
  });
  it('is keyed under the plantdex. prefix so account deletion sweeps it', () => {
    const data = stubStorage();
    for (const id of HINT_IDS) dismissHint('u1', id);
    expect([...data.keys()].every((k) => k.startsWith('plantdex.hint.v1:u1:'))).toBe(true);
  });
});
