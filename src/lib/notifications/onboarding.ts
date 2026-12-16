/**
 * FIRST-FIND NOTIFICATION ONBOARDING. Pure: no DOM, no storage, no native module (the component wires those).
 *
 * The moment: the FIRST discovery celebration closes. The player sees one line saying what reminders include, and the
 * native iOS permission prompt is requested at once - there is no in-app "Yes, remind me" step in front of it.
 *
 *   granted -> reminders are switched on with the default GAMEPLAY categories, using the existing caps and quiet hours
 *   denied  -> recorded, never asked again; Settings explains how to enable it in iOS Settings
 *
 * NEVER OVERRIDES A CHOICE. If the player has already saved any reminder preference in this scope, nothing here runs.
 * COLLECTION announcements, board nudges and anything promotional stay OFF until the player turns them on in Settings.
 * No new notification type, schedule, cap or deep link is introduced: `NotificationBridge` plans from prefs exactly as before.
 */
import { DEFAULT_PREFS, type NotificationCategory, type NotificationPrefs } from './types';
import type { NotificationPermission } from '../native-wrapper/native-notifications';

/**
 * The gameplay categories auto-enabled on a grant, each at its EXISTING default. Card of the Day is on this list but its
 * default is OFF (it is a subscription that needs an account and the player's own choice - see `DEFAULT_PREFS`), so it
 * stays off here too. Every category NOT listed (collection announcements, board nudges) is forced off.
 */
export const ONBOARDING_GAMEPLAY_CATEGORIES: readonly NotificationCategory[] = ['companion', 'cardOfTheDay', 'seasonal', 'regional', 'funFact'];

/** One line. It names what a reminder can be about, how often, and where to change it. */
export const ONBOARDING_LINE =
  'Reminders come up to three times a day, between 10am and 7pm: plants recorded in your region, the season, your garden growing and card facts. Change them any time in your profile.';

export const DENIED_HELP = 'Notifications are turned off for Plantdex in iOS Settings. To turn them on, open Settings, then Plantdex, then Notifications.';

export interface OnboardingInput {
  asked: boolean;
  hasStoredPrefs: boolean;
  permission: NotificationPermission;
}

/** Whether to run at all. Once only, and never over a choice the player already made. */
export function shouldOnboard(input: OnboardingInput): boolean {
  return !input.asked && !input.hasStoredPrefs;
}

/** Whether the native prompt is needed: only while the OS has not been asked. */
export function needsOsPrompt(permission: NotificationPermission): boolean {
  return permission === 'prompt';
}

/** The preferences a grant produces: existing defaults for gameplay categories, everything else off. */
export function grantedPrefs(current: NotificationPrefs): NotificationPrefs {
  const categories = { ...current.categories };
  for (const category of Object.keys(categories) as NotificationCategory[]) {
    categories[category] = ONBOARDING_GAMEPLAY_CATEGORIES.includes(category) ? DEFAULT_PREFS.categories[category] : false;
  }
  return { ...current, enabled: true, categories };
}

/**
 * THE OS PERMISSION AND THE IN-APP SWITCH MUST NOT DISAGREE. When iOS says reminders are allowed (the welcome page's alert, the first-find alert, or the
 * Notifications switch in iOS Settings) and the player has not turned them off themselves in Plantdex, they are ON: the in-app preference is switched on with
 * the same default categories a grant always produced. A player's own "off" in Settings is the one thing that is never overridden. Pure.
 */
export function shouldSwitchOnFromPermission(input: { permission: NotificationPermission; enabled: boolean; userOff: boolean }): boolean {
  return input.permission === 'granted' && !input.enabled && !input.userOff;
}

export type OnboardingRecord = { at: string; outcome: NotificationPermission };

export function parseOnboardingRecord(raw: string | null): OnboardingRecord | null {
  try {
    const v = raw ? (JSON.parse(raw) as Partial<OnboardingRecord>) : null;
    if (!v || typeof v.at !== 'string' || (v.outcome !== 'granted' && v.outcome !== 'denied' && v.outcome !== 'prompt')) return null;
    return { at: v.at, outcome: v.outcome };
  } catch {
    return null;
  }
}
