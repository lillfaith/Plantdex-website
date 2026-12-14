/**
 * WHAT'S NEXT, EXPLORER? The choice logic, pure.
 *
 * After a find the player has one question, and the product's answer is the loop:
 * Discover -> Learn -> Explore/Master. This module picks at most three real next steps for the card
 * just collected, and every sentence in them comes from a function that already exists:
 * `nextStepFor` and `nextStageHint` (the mastery wording),  * `habitatOf` and the deck (what is left to find), `xpForDiscoveries` (what a find pays).
 *
 * NOTHING HERE PAYS, AWARDS OR RECORDS. It reads a state and returns text and links. No XP figure
 * is stated except a Field Card's honest zero, no threshold is restated, and no rule is invented:
 * "first" is derived from the discovery count, not stored, and the next card to look for is named by
 * habitat and a count, never by species, so it never reveals what is left in the deck.
 */
import type { HerbdexState, Herb } from './types';
import { getPrintedCard, PRINTED_CARDS, SEASON_LABEL } from './deck';
import { habitatOf, HABITAT_LABEL } from './habitat';
import { nextStepFor, stageFor, tracksMastery } from './mastery';
import { nextStageHint, stageForState, STAGE_LABEL } from './garden';
import { xpForDiscoveries } from './progression';
import { getCatalogueEntry } from './catalogue';

export const MAX_ACTIONS = 3;

export type NextActionKind = 'learn' | 'master' | 'explore' | 'garden' | 'scan';

export interface NextAction {
  kind: NextActionKind;
  title: string;
  detail: string;
  href: string;
}

export interface WhatsNext {
  /** True only for the player's very first discovery: derived, never stored. */
  first: boolean;
  /** The three-step loop, with which step this find has completed. Only meaningful when `first`. */
  loop: readonly { label: string; state: 'done' | 'now' | 'next' }[];
  /** Primary first. At most MAX_ACTIONS. Never empty. */
  actions: NextAction[];
  /** One honest line about what this find paid, when that is worth saying (Field Cards). */
  note?: string;
}

export interface WhatsNextInput {
  herbId: string;
  state: HerbdexState;
}

export const FIRST_LOOP = [
  { label: 'Discover', state: 'done' },
  { label: 'Learn', state: 'now' },
  { label: 'Explore', state: 'next' },
] as const;

function cardHref(herbId: string): string {
  return `/herbdex/${herbId}`;
}

/** Cards in the printed deck not yet found. Counts only; naming one would spoil the deck. */
function uncollected(state: HerbdexState): Herb[] {
  return PRINTED_CARDS.filter((card) => !state.discoveries[card.id]);
}

function exploreAction(state: HerbdexState, herb: Herb): NextAction {
  const left = uncollected(state);
  if (left.length === 0) {
    return {
      kind: 'scan',
      title: 'Keep exploring',
      detail: 'Every card in the deck is found. Scan any plant to see what else is out there.',
      href: '/scan',
    };
  }
  const habitat = habitatOf(herb.id)?.primary;
  if (habitat) {
    const inHabitat = left.filter((card) => habitatOf(card.id)?.primary === habitat).length;
    if (inHabitat > 0) {
      return {
        kind: 'explore',
        title: `Find another ${HABITAT_LABEL[habitat]} plant`,
        detail: `${inHabitat} ${HABITAT_LABEL[habitat]} ${inHabitat === 1 ? 'card is' : 'cards are'} still to find.`,
        href: '/scan',
      };
    }
  }
  const inSeason = left.filter((card) => card.season === herb.season).length;
  if (inSeason > 0) {
    return {
      kind: 'explore',
      title: `Look for another ${SEASON_LABEL[herb.season]} plant`,
      detail: `${inSeason} ${SEASON_LABEL[herb.season]} ${inSeason === 1 ? 'card is' : 'cards are'} still to find.`,
      href: '/scan',
    };
  }
  return {
    kind: 'scan',
    title: 'Scan another plant',
    detail: `${left.length} ${left.length === 1 ? 'card is' : 'cards are'} still to find.`,
    href: '/scan',
  };
}

function gardenAction(state: HerbdexState, herbId: string): NextAction | null {
  const stage = stageForState(state, herbId);
  if (!stage) return null;
  return {
    kind: 'garden',
    title: 'See it in your Garden',
    detail: `It is growing there as a ${STAGE_LABEL[stage].toLowerCase()}.`,
    href: '/garden',
  };
}

export function whatsNext(input: WhatsNextInput): WhatsNext | null {
  const herb = getCatalogueEntry(input.herbId);
  if (!herb || !input.state.discoveries[input.herbId]) return null;

  const discoveries = Object.keys(input.state.discoveries).length;
  const first = discoveries === 1;
  const stage = stageFor(input.state, herb.id);
  const printed = Boolean(getPrintedCard(herb.id)) && tracksMastery(herb.id);

  const ordered: (NextAction | null)[] = [];
  if (printed && stage === 'discovered') {
    ordered.push({
      kind: 'learn',
      title: 'Learn this card',
      detail: nextStepFor('discovered') ?? '',
      href: `${cardHref(herb.id)}#card-mastery`,
    });
  } else if (printed && stage === 'learned') {
    ordered.push({
      kind: 'master',
      title: `Master it: ${nextStageHint('growing') ?? 'find it again'}`,
      detail: nextStepFor('learned') ?? '',
      href: '/scan',
    });
  }
  ordered.push(exploreAction(input.state, herb));
  ordered.push(gardenAction(input.state, herb.id));

  const actions = ordered.filter((a): a is NextAction => a !== null).slice(0, MAX_ACTIONS);

  const note =
    xpForDiscoveries([herb.id]) === 0
      ? 'Field Cards pay no XP. This one is recorded as a find, nothing more.'
      : undefined;

  return { first, loop: FIRST_LOOP, actions, note };
}
