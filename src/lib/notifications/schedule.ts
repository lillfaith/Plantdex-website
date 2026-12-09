import { getCatalogueEntry } from '../catalogue';
import type { HerbdexState } from '../types';
import type { EcoRegionCode } from '../species-regions';
import {
  collectionCandidates,
  companionCandidates,
  funFactCandidates,
  leaderboardCandidates,
  regionalCandidates,
  seasonalCandidates,
} from './content';
import { CARD_OF_THE_DAY_ROUTE } from './deep-link';
import {
  NOTIFICATION_CATEGORIES,
  type BoardSnapshot,
  type Candidate,
  type NotificationCategory,
  type NotificationPrefs,
  type PlannedNotification,
} from './types';

/**
 * The pure scheduler: state + preferences in, the next few notifications out.
 *
 * Nothing here reads a clock, storage or the network: `now` is an argument, so the same inputs
 * always plan the same notifications. It never writes anything and never decides a claim's
 * truth (that is `content.ts`); it only chooses WHICH true things go out WHEN.
 */

export const PLAN_DAYS = 7;
/** Spacing between same-day notifications when the cap is above one. */
export const SLOT_GAP_MINUTES = 180;
/** Notification ids live above this floor so cancelling ours can never touch anybody else's. */
export const ID_FLOOR = 1_000_000;

/** What Card of the Day gives us. Agent A's `cardOfTheDay()` plugs in here; null means "no pick". */
export type CardOfTheDaySource = (dayKey: string, fireAt: Date) => { herbId: string } | null;
export const NO_CARD_OF_THE_DAY: CardOfTheDaySource = () => null;

export interface PlanInput {
  now: Date;
  prefs: NotificationPrefs;
  state: HerbdexState;
  regions: readonly EcoRegionCode[];
  /** Null unless the player is on the (opt-in) Field Board. */
  board: BoardSnapshot | null;
  cardOfTheDay?: CardOfTheDaySource;
  /** Candidate keys already sent or planned recently; never repeated. */
  recentKeys?: readonly string[];
  days?: number;
}

export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function atMinutes(day: Date, minutes: number): Date {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
  d.setMinutes(minutes);
  return d;
}

/**
 * Quiet hours: a time inside the window moves to the window's end if that is the SAME morning,
 * and is dropped (null) if it is the evening half, rather than being pushed to tomorrow where
 * it would collide with that day's own slot.
 */
export function respectQuietHours(minutes: number, prefs: NotificationPrefs): number | null {
  const q = prefs.quietHours;
  if (!q.enabled || q.startMinutes === q.endMinutes) return minutes;
  const wraps = q.startMinutes > q.endMinutes;
  const inside = wraps ? minutes >= q.startMinutes || minutes < q.endMinutes : minutes >= q.startMinutes && minutes < q.endMinutes;
  if (!inside) return minutes;
  if (wraps) return minutes < q.endMinutes ? q.endMinutes : null;
  return q.endMinutes;
}

function hash31(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ID_FLOOR + (h % (0x7fffffff - ID_FLOOR));
}

/** Start the pool at a day-dependent point so consecutive days differ even with no history. */
function rotated<T>(pool: T[], day: string): T[] {
  if (pool.length < 2) return pool;
  const start = hash31(day) % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)];
}

export function plan(input: PlanInput): PlannedNotification[] {
  const { now, prefs, state } = input;
  if (!prefs.enabled) return [];
  const days = input.days ?? PLAN_DAYS;
  const recent = new Set(input.recentKeys ?? []);
  const used = new Set<string>();
  const out: PlannedNotification[] = [];
  const cotd = input.cardOfTheDay ?? NO_CARD_OF_THE_DAY;
  const enabled = NOTIFICATION_CATEGORIES.filter((c) => c !== 'cardOfTheDay' && prefs.categories[c]);
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (let i = 0; i < days; i++) {
    const day = new Date(startDay.getFullYear(), startDay.getMonth(), startDay.getDate() + i);

    // Card of the Day: its own slot, outside the cap, only when subscribed AND a pick exists.
    if (prefs.categories.cardOfTheDay) {
      const minutes = respectQuietHours(prefs.cardOfTheDayMinutes, prefs);
      const fireAt = minutes === null ? null : atMinutes(day, minutes);
      const pick = fireAt ? cotd(dayKey(day), fireAt) : null;
      const herb = pick ? getCatalogueEntry(pick.herbId) : undefined;
      if (pick && herb && fireAt) {
        const key = `cotd:${dayKey(day)}`;
        if (fireAt.getTime() > now.getTime() && !used.has(key)) {
          used.add(key);
          out.push({
            key,
            category: 'cardOfTheDay',
            title: `\u{1F3B4} Card of the Day: ${herb.commonName}`,
            body: "Today's card is ready for you. Come take a look! \u{2728}",
            route: CARD_OF_THE_DAY_ROUTE,
            evidence: `cardOfTheDay(${dayKey(day)})`,
            id: 0,
            fireAt,
          });
        }
      }
    }

    // Everything else: up to maxPerDay, a different category per slot where possible.
    const pools = new Map<NotificationCategory, Candidate[]>();
    const poolFor = (c: NotificationCategory): Candidate[] => {
      let p = pools.get(c);
      if (!p) {
        p =
          c === 'regional' ? regionalCandidates(state, input.regions)
          : c === 'seasonal' ? seasonalCandidates(state, day)
          : c === 'leaderboard' ? leaderboardCandidates(input.board)
          : c === 'funFact' ? rotated(funFactCandidates(state), dayKey(day))
          : c === 'companion' ? companionCandidates(state)
          : collectionCandidates(state);
        pools.set(c, p);
      }
      return p;
    };
    const todaysCategories = new Set<NotificationCategory>();
    for (let slot = 0; slot < prefs.maxPerDay; slot++) {
      const minutes = respectQuietHours(prefs.deliveryMinutes + slot * SLOT_GAP_MINUTES, prefs);
      if (minutes === null) break;
      const fireAt = atMinutes(day, minutes);
      if (fireAt.getTime() <= now.getTime()) continue;
      const order = enabled.map((_, k) => enabled[(k + i + slot) % enabled.length]!);
      const ranked = [...order.filter((c) => !todaysCategories.has(c)), ...order.filter((c) => todaysCategories.has(c))];
      let chosen: Candidate | undefined;
      for (const category of ranked) {
        const pool = poolFor(category);
        // Fun facts do not repeat until the whole pool has been used; then the cycle starts again.
        const exhausted = category === 'funFact' && pool.length > 0 && pool.every((c) => recent.has(c.key) || used.has(c.key));
        chosen = pool.find(
          (c) =>
            !used.has(c.key) &&
            (exhausted || !recent.has(c.key)) &&
            (c.validUntil === undefined || c.validUntil >= fireAt.getTime()),
        );
        if (chosen) break;
      }
      if (!chosen) continue;
      used.add(chosen.key);
      todaysCategories.add(chosen.category);
      out.push({ ...chosen, id: 0, fireAt });
    }
  }

  out.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  const ids = new Set<number>();
  for (const n of out) {
    let id = hash31(`${n.key}@${Math.floor(n.fireAt.getTime() / 60000)}`);
    while (ids.has(id)) id = id + 1 >= 0x7fffffff ? ID_FLOOR : id + 1;
    ids.add(id);
    n.id = id;
  }
  return out;
}

/** What to do to the OS queue so it equals `planned`: cancel what is outdated, add what is new. */
export function diffPlan(
  pendingIds: readonly number[],
  planned: readonly PlannedNotification[],
): { cancel: number[]; schedule: PlannedNotification[] } {
  const want = new Set(planned.map((n) => n.id));
  const have = new Set(pendingIds);
  return {
    cancel: pendingIds.filter((id) => id >= ID_FLOOR && !want.has(id)),
    schedule: planned.filter((n) => !have.has(n.id)),
  };
}
