import { DEFAULT_PREFS, NOTIFICATION_CATEGORIES, type NotificationPrefs } from './types';

/**
 * Notification preferences, remembered on this device per account scope.
 *
 * LOCAL ONLY, and that is a decision. The one existing synced preference table is `profiles`,
 * which holds seven named choices and is pinned by `profile-schema.test.ts` to exactly those
 * columns; adding notification settings to it would be a migration and a schema-test change in
 * somebody else's lane. These settings hold no number anything is derived from, and a new device
 * has to ask for the OS permission again anyway, so nothing is lost by keeping them here. Under
 * `plantdex.` so account deletion's prefix sweep takes every scope.
 */
export const NOTIFICATION_PREFS_KEY = 'plantdex.notifications.v1';
export const NOTIFICATION_HISTORY_KEY = 'plantdex.notifications-history.v1';
export const NOTIFICATION_PLANNED_KEY = 'plantdex.notifications-planned.v1';
export const NOTIFICATION_ASKED_KEY = 'plantdex.notifications-asked.v1';
export const NOTIFICATION_ONBOARDING_KEY = 'plantdex.notifications-onboarding.v1';

const MAX_HISTORY = 60;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
function defaultStore(): Store | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
const k = (base: string, scope: string) => `${base}:${scope}`;

const minutes = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1440 ? v : fallback;

/** Rebuilds prefs from validated parts: unknown keys are dropped, bad values fall back. */
export function parsePrefs(raw: unknown): NotificationPrefs {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const cats = (o.categories && typeof o.categories === 'object' ? o.categories : {}) as Record<string, unknown>;
  const q = (o.quietHours && typeof o.quietHours === 'object' ? o.quietHours : {}) as Record<string, unknown>;
  const categories = { ...DEFAULT_PREFS.categories };
  for (const c of NOTIFICATION_CATEGORIES) if (typeof cats[c] === 'boolean') categories[c] = cats[c] as boolean;
  const cap = o.maxPerDay;
  return {
    enabled: o.enabled === true,
    categories,
    maxPerDay: cap === 2 || cap === 3 ? cap : 1,
    deliveryMinutes: minutes(o.deliveryMinutes, DEFAULT_PREFS.deliveryMinutes),
    cardOfTheDayMinutes: minutes(o.cardOfTheDayMinutes, DEFAULT_PREFS.cardOfTheDayMinutes),
    quietHours: {
      enabled: typeof q.enabled === 'boolean' ? q.enabled : DEFAULT_PREFS.quietHours.enabled,
      startMinutes: minutes(q.startMinutes, DEFAULT_PREFS.quietHours.startMinutes),
      endMinutes: minutes(q.endMinutes, DEFAULT_PREFS.quietHours.endMinutes),
    },
  };
}

export function readPrefs(scope: string, store: Store | null = defaultStore()): NotificationPrefs {
  try {
    const raw = store?.getItem(k(NOTIFICATION_PREFS_KEY, scope));
    return parsePrefs(raw ? JSON.parse(raw) : null);
  } catch {
    return parsePrefs(null);
  }
}

export function writePrefs(scope: string, prefs: NotificationPrefs, store: Store | null = defaultStore()): void {
  try {
    store?.setItem(k(NOTIFICATION_PREFS_KEY, scope), JSON.stringify(parsePrefs(prefs)));
  } catch {
    // A setting that cannot be saved must not break the page that changed it.
  }
}

/**
 * True when the player has EVER saved a reminder preference in this scope (the settings screen is the only writer).
 * Onboarding treats that as "already decided" and never overrides or re-asks. The empty-string case cannot happen:
 * `writePrefs` always stores a JSON object.
 */
export function hasStoredPrefs(scope: string, store: Store | null = defaultStore()): boolean {
  try {
    return store?.getItem(k(NOTIFICATION_PREFS_KEY, scope)) != null;
  } catch {
    return true; // cannot tell => assume they chose something and leave it alone
  }
}

/** Records how first-find onboarding ended, so a denial is on file and is never asked about again. */
export function writeOnboarding(scope: string, outcome: 'granted' | 'denied' | 'prompt', at: Date, store: Store | null = defaultStore()): void {
  try {
    store?.setItem(k(NOTIFICATION_ONBOARDING_KEY, scope), JSON.stringify({ at: at.toISOString(), outcome }));
  } catch {
    // ignore
  }
}

export function readOnboarding(scope: string, store: Store | null = defaultStore()): string | null {
  try {
    return store?.getItem(k(NOTIFICATION_ONBOARDING_KEY, scope)) ?? null;
  } catch {
    return null;
  }
}

export function readHistory(scope: string, store: Store | null = defaultStore()): string[] {
  try {
    const v = JSON.parse(store?.getItem(k(NOTIFICATION_HISTORY_KEY, scope)) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

export function writeHistory(scope: string, keys: readonly string[], store: Store | null = defaultStore()): void {
  try {
    store?.setItem(k(NOTIFICATION_HISTORY_KEY, scope), JSON.stringify(keys.slice(-MAX_HISTORY)));
  } catch {
    // ignore
  }
}

/** Whether the contextual ask has been made (answered either way) for this scope. */
export function wasAsked(scope: string, store: Store | null = defaultStore()): boolean {
  try {
    return store?.getItem(k(NOTIFICATION_ASKED_KEY, scope)) === '1';
  } catch {
    return true; // cannot remember it => never nag
  }
}

export function markAsked(scope: string, store: Store | null = defaultStore()): void {
  try {
    store?.setItem(k(NOTIFICATION_ASKED_KEY, scope), '1');
  } catch {
    // ignore
  }
}

/** The last plan as `[key, fireAtMs]`, so keys whose time has passed can be counted as sent. */
export function readPlanned(scope: string, store: Store | null = defaultStore()): [string, number][] {
  try {
    const v = JSON.parse(store?.getItem(k(NOTIFICATION_PLANNED_KEY, scope)) ?? '[]');
    return Array.isArray(v)
      ? v.filter((x): x is [string, number] => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'number')
      : [];
  } catch {
    return [];
  }
}

export function writePlanned(scope: string, planned: readonly [string, number][], store: Store | null = defaultStore()): void {
  try {
    store?.setItem(k(NOTIFICATION_PLANNED_KEY, scope), JSON.stringify(planned.slice(0, 40)));
  } catch {
    // ignore
  }
}

/** Fold plan entries whose time has passed into history. Returns the new history. */
export function deliveredKeys(history: readonly string[], planned: readonly [string, number][], nowMs: number): string[] {
  const out = [...history];
  for (const [key, at] of planned) if (at <= nowMs && !out.includes(key)) out.push(key);
  return out.slice(-MAX_HISTORY);
}
