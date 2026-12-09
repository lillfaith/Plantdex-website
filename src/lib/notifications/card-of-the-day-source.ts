import type { CardOfTheDayInfo } from '../coins';
import { NO_CARD_OF_THE_DAY, type CardOfTheDaySource } from './schedule';

/** Preview-only source (settings sheet): no pick, so nothing is invented. */
export const cardOfTheDaySource: CardOfTheDaySource = NO_CARD_OF_THE_DAY;

/**
 * The scheduler's Card of the Day source, built from what the SERVER last said (`card_of_the_day`).
 *
 * The pick is per UTC day and the server only discloses the current one, so a notification is planned
 * only when its fire time lies inside that UTC day (`[00:00 UTC, resets_at)`); a fire time on the far side
 * of the reset has no known card and gets none (the plan is rebuilt on every app open, which is what
 * "replaced daily" means). A completed day plans nothing, so a pending notification is cancelled by the
 * ordinary plan diff. The client never computes a pick.
 */
export function cardOfTheDaySourceFor(info: CardOfTheDayInfo | null): CardOfTheDaySource {
  if (!info || info.completed) return NO_CARD_OF_THE_DAY;
  const dayStart = Date.parse(`${info.day}T00:00:00Z`);
  return (_dayKey, fireAt) => {
    const t = fireAt.getTime();
    return Number.isFinite(dayStart) && t >= dayStart && t < info.resetsAt ? { herbId: info.herbId } : null;
  };
}
