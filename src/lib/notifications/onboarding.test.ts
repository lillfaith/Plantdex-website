import { describe, expect, it } from 'vitest';
import {
  DENIED_HELP,
  ONBOARDING_GAMEPLAY_CATEGORIES,
  ONBOARDING_LINE,
  grantedPrefs,
  needsOsPrompt,
  parseOnboardingRecord,
  shouldOnboard,
} from './onboarding';
import {
  NOTIFICATION_ASKED_KEY,
  NOTIFICATION_ONBOARDING_KEY,
  hasStoredPrefs,
  markAsked,
  parsePrefs,
  readOnboarding,
  readPrefs,
  wasAsked,
  writeOnboarding,
  writePrefs,
} from './preferences';
import { DEFAULT_PREFS, NOTIFICATION_CATEGORIES } from './types';
import { plan } from './schedule';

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
    expect(wasAsked('u2', s)).toBe(false);
    expect(Object.keys(s.data)).toEqual([`${NOTIFICATION_ASKED_KEY}:u1`]);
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
    expect(Object.keys(s.data)).toContain(`${NOTIFICATION_ONBOARDING_KEY}:u1`);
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
    expect(ONBOARDING_LINE).toMatch(/once a day/);
    expect(ONBOARDING_LINE).toMatch(/profile/);
    expect(DENIED_HELP).toMatch(/Settings.*Plantdex.*Notifications/);
  });

  it('is pure: no storage, clock, network or native module in the decision module', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const src = require('node:fs').readFileSync('src/lib/notifications/onboarding.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/localStorage|Date\.now|new Date\(|fetch\(|@capacitor/);
  });
});
