import { NO_CARD_OF_THE_DAY, type CardOfTheDaySource } from './schedule';

/**
 * The seam to Agent A's Card of the Day. Until `cardOfTheDay()` is merged this returns no pick, and the
 * scheduler then plans no Card of the Day notification at all (it will not invent a card). Wiring it is
 * one line here: see docs/release/engage/requests.md.
 */
export const cardOfTheDaySource: CardOfTheDaySource = NO_CARD_OF_THE_DAY;
