/**
 * Notification types. Pure data, no React, no Capacitor.
 *
 * A notification here is only ever a SENTENCE ABOUT SOMETHING THAT IS TRUE of the player's own
 * state or of the printed deck data at the moment it is planned. Every candidate carries the
 * `evidence` it was built from so a test (and a reviewer) can check the claim against its source.
 */
export const NOTIFICATION_CATEGORIES = [
  'regional',
  'seasonal',
  'leaderboard',
  'cardOfTheDay',
  'funFact',
  'companion',
  'collection',
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<NotificationCategory, { title: string; blurb: string }> = {
  regional: { title: 'Plants in your region', blurb: 'Plants recorded in the regions you chose.' },
  seasonal: { title: 'Seasonal alerts', blurb: "Cards whose printed season is now." },
  leaderboard: { title: 'Field Board', blurb: 'Only if you joined the board.' },
  cardOfTheDay: { title: 'Card of the Day', blurb: 'One card a day.' },
  funFact: { title: 'Card facts', blurb: 'Small facts printed on your cards.' },
  companion: { title: 'Companion growth', blurb: 'The next step for a plant in your garden.' },
  collection: { title: 'Collection progress', blurb: 'How close the next card or Field Card is.' },
};

export interface NotificationPrefs {
  /** Master switch. False until the player says yes (and the OS permission is granted). */
  enabled: boolean;
  categories: Record<NotificationCategory, boolean>;
  /** Frequency cap for everything except Card of the Day. */
  maxPerDay: 1 | 2 | 3;
  /** Local delivery time, minutes after midnight. */
  deliveryMinutes: number;
  /** Card of the Day delivery time, minutes after midnight. */
  cardOfTheDayMinutes: number;
  quietHours: { enabled: boolean; startMinutes: number; endMinutes: number };
}

export const DEFAULT_PREFS: NotificationPrefs = Object.freeze({
  enabled: false,
  categories: Object.freeze({
    regional: true,
    seasonal: true,
    leaderboard: true,
    cardOfTheDay: false, // a subscription: never on until the player chooses it
    funFact: true,
    companion: true,
    collection: true,
  }),
  // THE AUTOMATIC SEQUENCE (owner decision 2026-12-16): up to three reminders a day, all between 10am and 7pm LOCAL time. The first goes at 10:00 and the next two follow
  // at 13:00 and 16:00 (`SLOT_GAP_MINUTES`); quiet hours are 19:00 to 10:00, so nothing can fall outside the window whatever else changes. Card of the Day, which sits outside the cap,
  // goes at 11:30.
  maxPerDay: 3,
  deliveryMinutes: 10 * 60,
  cardOfTheDayMinutes: 11 * 60 + 30,
  quietHours: Object.freeze({ enabled: true, startMinutes: 19 * 60, endMinutes: 10 * 60 }),
}) as NotificationPrefs;

/** A sentence plus where tapping it goes. `key` is the dedupe identity. */
export interface Candidate {
  key: string;
  category: NotificationCategory;
  title: string;
  body: string;
  route: string;
  /** The data this claim is built from, for review. Never shown to the player. */
  evidence: string;
  /** Latest instant this may still be said (epoch ms). Past it the claim may have gone stale. */
  validUntil?: number;
}

export interface PlannedNotification extends Candidate {
  /** Stable positive 31-bit id, derived from key + day so a re-plan reproduces it. */
  id: number;
  fireAt: Date;
}

/** The latest Field Board answer the app holds, for opted-in players only. */
export interface BoardSnapshot {
  fetchedAt: number;
  standing: number;
  /** Points to the next standing, or null when nobody is above. */
  pointsToNext: number | null;
}
