import { describe, expect, it } from 'vitest';
import {
  DENIED_HELP,
  ONBOARDING_GAMEPLAY_CATEGORIES,
  ONBOARDING_LINE,
  grantedPrefs,
  needsOsPrompt,
  parseOnboardingRecord,
  shouldOnboard,
  shouldSwitchOnFromPermission,
} from './onboarding';
import {
  NOTIFICATION_ASKED_KEY,
  NOTIFICATION_ONBOARDING_KEY,
  NOTIFICATION_PREFS_KEY,
  hasStoredPrefs,
  markAsked,
  parsePrefs,
  readOnboarding,
  readPrefs,
  readUserOff,
  wasAsked,
  writeOnboarding,
  writePrefs,
  writeUserOff,
} from './preferences';
import { DEFAULT_PREFS, NOTIFICATION_CATEGORIES } from './types';
import { plan, SLOT_GAP_MINUTES } from './schedule';

function store() {
  const data: Record<string, string> = {};
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), removeItem: (k: string) => void delete data[k] };
}

describe('first-find notification onboarding', () => {
  it('asks only for a scope that was never asked and has no saved preference (once only, never over a choice)', () => {
    expect(shouldOnboard({ asked: false, hasStoredPrefs: false, permission: 'prompt' })).toBe(true);
    expect(shouldOnboard({ asked: true, hasStoredPrefs: false, permission: 'prompt' })).toBe(false);
    expect(shouldOnboard({ asked: false, hasStoredPrefs: true, permission: 'prompt' })).toBe(false);
  });

  it('is spent by markAsked and survives a reload, so it is once only', () => {
    const s = store();
    expect(wasAsked('u1', s)).toBe(false);
    markAsked('u1', s);
    expect(wasAsked('u1', s)).toBe(true);
    expect(wasAsked('u2', s)).toBe(true); // reminders belong to the DEVICE: another account on it is not asked again
    expect(Object.keys(s.data)).toEqual([`${NOTIFICATION_ASKED_KEY}:device`]);
  });

  it('prompts the OS only while it has not been asked', () => {
    expect(needsOsPrompt('prompt')).toBe(true);
    expect(needsOsPrompt('granted')).toBe(false);
    expect(needsOsPrompt('denied')).toBe(false);
  });

  it('grant: switches reminders on with the existing default gameplay categories and nothing promotional', () => {
    const next = grantedPrefs(parsePrefs(null));
    expect(next.enabled).toBe(true);
    for (const c of ['companion', 'seasonal', 'regional', 'funFact'] as const) expect(next.categories[c], c).toBe(true);
    // Each listed category sits at its EXISTING default: Card of the Day is a subscription and defaults off.
    expect(next.categories.cardOfTheDay).toBe(DEFAULT_PREFS.categories.cardOfTheDay);
    // Collection announcements and board nudges stay OFF until the player opts in.
    expect(next.categories.collection).toBe(false);
    expect(next.categories.leaderboard).toBe(false);
    for (const c of NOTIFICATION_CATEGORIES) if (!ONBOARDING_GAMEPLAY_CATEGORIES.includes(c)) expect(next.categories[c], c).toBe(false);
    // Existing caps and quiet hours are untouched.
    expect(next.maxPerDay).toBe(DEFAULT_PREFS.maxPerDay);
    expect(next.quietHours).toEqual(DEFAULT_PREFS.quietHours);
    expect(next.deliveryMinutes).toBe(DEFAULT_PREFS.deliveryMinutes);
  });

  it('grant: the existing planner then schedules those categories (caps and quiet hours apply) and none that are off', () => {
    const prefs = grantedPrefs(parsePrefs(null));
    const planned = plan({ now: new Date('2026-12-09T12:00:00'), prefs, state: { discoveries: { 'taraxacum-officinale': '2026-12-09T10:00:00Z' }, learned: {}, mastered: {}, research: {}, achievements: {} } as never, regions: [], board: null, cardOfTheDay: undefined, recentKeys: [] });
    expect(planned.length).toBeGreaterThan(0);
    expect(planned.length).toBeLessThanOrEqual(prefs.maxPerDay * 7);
    for (const p of planned) {
      expect(['companion', 'seasonal', 'regional', 'funFact']).toContain(p.category);
      const h = p.fireAt.getHours() * 60 + p.fireAt.getMinutes();
      expect(h >= prefs.quietHours.endMinutes && h < prefs.quietHours.startMinutes).toBe(true);
    }
  });

  it('deny: nothing is enabled, the denial is on file, and the scope is never asked again', () => {
    const s = store();
    markAsked('u1', s);
    writeOnboarding('u1', 'denied', new Date('2026-12-09T00:00:00Z'), s);
    expect(parseOnboardingRecord(readOnboarding('u1', s))).toEqual({ at: '2026-12-09T00:00:00.000Z', outcome: 'denied' });
    expect(Object.keys(s.data)).toContain(`${NOTIFICATION_ONBOARDING_KEY}:device`);
    expect(hasStoredPrefs('u1', s)).toBe(false); // no preference was written by a denial
    expect(readPrefs('u1', s).enabled).toBe(false);
    expect(shouldOnboard({ asked: wasAsked('u1', s), hasStoredPrefs: hasStoredPrefs('u1', s), permission: 'denied' })).toBe(false);
  });

  it('existing preferences are preserved: any saved preference means onboarding does not run', () => {
    const s = store();
    expect(hasStoredPrefs('u1', s)).toBe(false);
    writePrefs('u1', { ...DEFAULT_PREFS, enabled: false, categories: { ...DEFAULT_PREFS.categories, funFact: false } }, s);
    expect(hasStoredPrefs('u1', s)).toBe(true);
    expect(shouldOnboard({ asked: false, hasStoredPrefs: hasStoredPrefs('u1', s), permission: 'prompt' })).toBe(false);
    expect(readPrefs('u1', s).categories.funFact).toBe(false);
  });

  it('says what reminders include in one line and tells a denied player where to turn them on', () => {
    expect(ONBOARDING_LINE).not.toMatch(/\n/);
    expect(ONBOARDING_LINE).toMatch(/three times a day, between 10am and 7pm/);
    expect(ONBOARDING_LINE).toMatch(/profile/);
    expect(DENIED_HELP).toMatch(/Settings.*Plantdex.*Notifications/);
  });

  it('is pure: no storage, clock, network or native module in the decision module', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const src = require('node:fs').readFileSync('src/lib/notifications/onboarding.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/localStorage|Date\.now|new Date\(|fetch\(|@capacitor/);
  });
});

describe('reminders belong to the device, not the account', () => {
  const mem = () => {
    const data: Record<string, string> = {};
    return {
      data,
      get length() { return Object.keys(data).length; },
      key: (i: number) => Object.keys(data)[i] ?? null,
      getItem: (k: string) => (k in data ? data[k]! : null),
      setItem: (k: string, v: string) => { data[k] = v; },
      removeItem: (k: string) => { delete data[k]; },
    };
  };
  it('preferences turned on while signed out are the same preferences once signed in (and the other way round)', () => {
    const s = mem();
    writePrefs('device', { ...DEFAULT_PREFS, enabled: true }, s);
    expect(readPrefs('user-123', s).enabled).toBe(true);
    expect(hasStoredPrefs('user-123', s)).toBe(true);
    writePrefs('user-123', { ...DEFAULT_PREFS, enabled: false }, s);
    expect(readPrefs('device', s).enabled).toBe(false);
  });
  it('preferences an earlier build saved under an account id are adopted once, and the copy with reminders ON wins', () => {
    const s = mem();
    s.setItem(`${NOTIFICATION_PREFS_KEY}:user-a`, JSON.stringify({ ...DEFAULT_PREFS, enabled: false }));
    s.setItem(`${NOTIFICATION_PREFS_KEY}:user-b`, JSON.stringify({ ...DEFAULT_PREFS, enabled: true }));
    expect(readPrefs('user-a', s).enabled).toBe(true);
    expect(s.getItem(`${NOTIFICATION_PREFS_KEY}:device`)).not.toBeNull();
  });
  it('iOS allowing reminders switches them on unless the player turned them off themselves', () => {
    expect(shouldSwitchOnFromPermission({ permission: 'granted', enabled: false, userOff: false })).toBe(true);
    expect(shouldSwitchOnFromPermission({ permission: 'granted', enabled: false, userOff: true })).toBe(false);
    expect(shouldSwitchOnFromPermission({ permission: 'granted', enabled: true, userOff: false })).toBe(false);
    expect(shouldSwitchOnFromPermission({ permission: 'denied', enabled: false, userOff: false })).toBe(false);
    expect(shouldSwitchOnFromPermission({ permission: 'prompt', enabled: false, userOff: false })).toBe(false);
    const s = mem();
    expect(readUserOff(s)).toBe(false);
    writeUserOff(true, s);
    expect(readUserOff(s)).toBe(true);
    writeUserOff(false, s);
    expect(readUserOff(s)).toBe(false);
  });
});

describe('the automatic sequence: up to three a day, between 10am and 7pm', () => {
  it('defaults are 3 a day from 10:00 with quiet hours 19:00 to 10:00, and every slot falls inside the window', () => {
    expect(DEFAULT_PREFS.maxPerDay).toBe(3);
    expect(DEFAULT_PREFS.deliveryMinutes).toBe(10 * 60);
    expect(DEFAULT_PREFS.quietHours).toEqual({ enabled: true, startMinutes: 19 * 60, endMinutes: 10 * 60 });
    for (let slot = 0; slot < DEFAULT_PREFS.maxPerDay; slot += 1) {
      const at = DEFAULT_PREFS.deliveryMinutes + slot * SLOT_GAP_MINUTES;
      expect(at).toBeGreaterThanOrEqual(10 * 60);
      expect(at).toBeLessThan(19 * 60);
    }
    expect(DEFAULT_PREFS.cardOfTheDayMinutes).toBeGreaterThanOrEqual(10 * 60);
    expect(DEFAULT_PREFS.cardOfTheDayMinutes).toBeLessThan(19 * 60);
  });
  it('a saved set of the old untouched defaults (1 a day at 18:00, quiet 21:00 to 08:00) moves to the new sequence; a customised one is left alone', () => {
    const legacy = { enabled: true, maxPerDay: 1, deliveryMinutes: 18 * 60, cardOfTheDayMinutes: 9 * 60, quietHours: { enabled: true, startMinutes: 21 * 60, endMinutes: 8 * 60 } };
    expect(parsePrefs(legacy)).toMatchObject({ enabled: true, maxPerDay: 3, deliveryMinutes: 10 * 60 });
    expect(parsePrefs({ ...legacy, deliveryMinutes: 17 * 60 })).toMatchObject({ maxPerDay: 1, deliveryMinutes: 17 * 60 });
  });
});
