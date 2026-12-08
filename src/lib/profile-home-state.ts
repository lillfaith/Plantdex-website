import type { HerbdexState } from './types';
import { getCollectibleCard } from './deck';
import type { Herb } from './types';

/**
 * Which centerpiece Home shows (D2.2 priority rule, D2.3 states). Pure and derived: it reads
 * discoveries / learned / mastered and the offered research tasks and nothing else, so it adds
 * no state, counter or timer. First match wins.
 *
 *   new            no discoveries
 *   firstDiscovery exactly one discovery and nothing learned yet (derived, not session-scoped,
 *                  so it is stable across reloads and cannot replay a celebration)
 *   mastery        some printed card is learned, not mastered
 *   learning       some printed card is discovered, not learned
 *   research       an offered research task still has an unmet step
 *   collector      default
 */
export type HomeStateId = 'new' | 'firstDiscovery' | 'mastery' | 'learning' | 'research' | 'collector';

export interface HomeStateInput {
  state: HerbdexState;
  /** True when an offered research task is incomplete (caller derives it from progressForTask). */
  researchActive: boolean;
}

/** Printed cards at a given stage, most recent timestamp first, then lowest card number. */
function pick(state: HerbdexState, from: 'discovered' | 'learned'): Herb[] {
  const learned = state.learned ?? {};
  const mastered = state.mastered ?? {};
  const stamps = from === 'discovered' ? state.discoveries : learned;
  const out: Herb[] = [];
  for (const id of Object.keys(stamps)) {
    const herb = getCollectibleCard(id);
    if (!herb) continue;
    if (from === 'discovered' && learned[id]) continue;
    if (from === 'learned' && mastered[id]) continue;
    out.push(herb);
  }
  return out.sort((a, b) => {
    const ta = stamps[a.id] ?? '';
    const tb = stamps[b.id] ?? '';
    return ta === tb ? a.cardNumber - b.cardNumber : ta < tb ? 1 : -1;
  });
}

export function homeCandidates(state: HerbdexState) {
  return { toLearn: pick(state, 'discovered'), toMaster: pick(state, 'learned') };
}

export function homeStateFor({ state, researchActive }: HomeStateInput): HomeStateId {
  const found = Object.keys(state.discoveries).length;
  if (found === 0) return 'new';
  const { toLearn, toMaster } = homeCandidates(state);
  const learnedCount = Object.keys(state.learned ?? {}).length;
  if (found === 1 && learnedCount === 0 && toLearn.length === 1) return 'firstDiscovery';
  if (toMaster.length > 0) return 'mastery';
  if (toLearn.length > 0) return 'learning';
  if (researchActive) return 'research';
  return 'collector';
}

/** Every state that currently applies, in priority order (feeds "Also waiting"). */
export function homeWaiting(input: HomeStateInput): HomeStateId[] {
  const { toLearn, toMaster } = homeCandidates(input.state);
  const out: HomeStateId[] = [];
  if (toMaster.length) out.push('mastery');
  if (toLearn.length) out.push('learning');
  if (input.researchActive) out.push('research');
  return out;
}

