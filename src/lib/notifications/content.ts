import { getCatalogueEntry } from '../catalogue';
import { PRINTED_CARDS, PRINTED_DECK_SIZE } from '../deck';
import { fieldCardProgress, isFieldCard, slotsUnlockedAt } from '../field-cards';
import { allFunFacts } from '../fun-facts';
import { nextStageHint, stageForState } from '../garden';
import { progressFromState } from '../progression';
import { siteCautionFor } from '../card-cautions';
import { currentSeason } from '../research';
import { ECO_REGIONS, occurrenceForRegion, type EcoRegionCode } from '../species-regions';
import type { HerbdexState, Herb } from '../types';
import { routeForCard } from './deep-link';
import type { BoardSnapshot, Candidate } from './types';

/**
 * The truthfulness rules, in one place. Every sentence below is built from data the app
 * actually holds, and each says no more than that data does:
 *
 *  - REGIONAL says "has been recorded in your region", never "spotted", "recent", "nearby" or
 *    "today": `species-regions.json` is historical occurrence at region scale, with no date and
 *    no position. It only names plants the player has not yet found, in regions they CHOSE.
 *  - SEASONAL reads the season printed on the card for the day it will be shown.
 *  - LEADERBOARD exists only for a player on the board, from a snapshot that says when it was
 *    taken ("Last time you checked"), and expires with it.
 *  - FACTS repeat a printed card field verbatim, only for a card the player has already found,
 *    never a card carrying a printed warning or a site caution, and never about preparation,
 *    parts or traditional use.
 *  - COMPANION and COLLECTION are read straight off the player's own state.
 */

const MS_DAY = 86_400_000;
/** A board standing is only repeated for this long after it was fetched. */
export const BOARD_SNAPSHOT_TTL_MS = 2 * MS_DAY;

const found = (state: HerbdexState, id: string) => Object.hasOwn(state.discoveries, id);
const lower = (s: string) => s.toLowerCase();
function list(parts: readonly string[]): string {
  const p = parts.map(lower);
  return p.length <= 1 ? (p[0] ?? '') : `${p.slice(0, -1).join(', ')} and ${p[p.length - 1]}`;
}

export function regionalCandidates(state: HerbdexState, regions: readonly EcoRegionCode[]): Candidate[] {
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const code of regions) {
    const region = ECO_REGIONS.find((r) => r.code === code);
    if (!region) continue;
    for (const { herbId, occurrence } of occurrenceForRegion(region.id)) {
      const herb = getCatalogueEntry(herbId);
      if (!herb || found(state, herbId) || seen.has(herbId)) continue;
      if (occurrence !== 'confirmed' && occurrence !== 'likely') continue;
      seen.add(herbId);
      const where = occurrence === 'confirmed' ? 'in your region' : 'in parts of your region';
      out.push({
        key: `regional:${herbId}`,
        category: 'regional',
        title: `\u{1F33F} ${herb.commonName} has been recorded ${where}!`,
        body: 'Keep an eye out for a new companion. \u{1F440}',
        route: routeForCard(herbId),
        evidence: `species-regions.json ${herbId} ${code} ${occurrence}`,
      });
    }
  }
  return out.sort((a, b) => a.key.localeCompare(b.key));
}

export function seasonalCandidates(state: HerbdexState, day: Date): Candidate[] {
  const season = currentSeason(day);
  return PRINTED_CARDS.filter((h) => h.season === season && !found(state, h.id)).map((h) => ({
    key: `seasonal:${h.id}:${season}`,
    category: 'seasonal' as const,
    title: `\u{1F340} It's ${season}: ${h.commonName}'s season!`,
    body: `${h.commonName}'s card lists ${season} as its season. A good time to look for it. \u{1F440}`,
    route: '/seasons',
    evidence: `herbs.json ${h.id}.season=${h.season}`,
  }));
}

export function leaderboardCandidates(board: BoardSnapshot | null): Candidate[] {
  if (!board) return [];
  const tail =
    board.pointsToNext === null
      ? "You're at the top. Keep exploring! \u{1F31F}"
      : `${board.pointsToNext} ${board.pointsToNext === 1 ? 'point' : 'points'} to the next spot. \u{1F4AA}`;
  return [
    {
      key: `leaderboard:${board.standing}:${board.pointsToNext ?? 'top'}`,
      category: 'leaderboard',
      title: `\u{1F3C6} Last time you checked, you were #${board.standing} on the Field Board`,
      body: tail,
      route: '/leaderboard',
      evidence: `standings function row, fetchedAt=${board.fetchedAt}`,
      validUntil: board.fetchedAt + BOARD_SNAPSHOT_TTL_MS,
    },
  ];
}

/** Whether a card may be quoted in a fact: nothing printed or added as a hazard. */
export function factSafe(herb: Herb): boolean {
  return !herb.warning && !siteCautionFor(herb);
}

export function factCandidates(state: HerbdexState): Candidate[] {
  const out: Candidate[] = [];
  for (const id of Object.keys(state.discoveries).sort()) {
    const herb = getCatalogueEntry(id);
    if (!herb || !factSafe(herb)) continue;
    if (herb.back.aromatic.length > 0) {
      out.push({
        key: `fact:${id}:aromatic`,
        category: 'funFact',
        title: '\u{1F443} Did you know?',
        body: `${herb.commonName}'s card describes the aroma as ${list(herb.back.aromatic)}. Tap to open the card. \u{2728}`,
        route: routeForCard(id),
        evidence: `herbs.json ${id}.back.aromatic`,
      });
    }
    if (herb.back.compounds.length > 0) {
      out.push({
        key: `fact:${id}:compounds`,
        category: 'funFact',
        title: '\u{1F52C} Did you know?',
        body: `${herb.commonName}'s card lists ${list(herb.back.compounds)} among its signature compounds. \u{1F9EA}`,
        route: routeForCard(id),
        evidence: `herbs.json ${id}.back.compounds`,
      });
    }
  }
  return out;
}

/**
 * Owner-supplied fun facts, one per plant, from `fun-facts.json`. Any plant the catalogue holds is eligible
 * regardless of discovery (the expansion gate already decides what the catalogue holds, and held cards are not
 * in the data), except a Field Card, which only appears once the player has unlocked it with XP. The tap goes to
 * that plant's profile. Wording is the owner's, shown unchanged.
 */
export function funFactCandidates(state: HerbdexState): Candidate[] {
  const unlocked = new Set(
    slotsUnlockedAt(progressFromState(state).xp).flatMap((slot) => (slot.card ? [slot.card.id] : [])),
  );
  const out: Candidate[] = [];
  for (const f of allFunFacts()) {
    if (isFieldCard(f.herbId) && !unlocked.has(f.herbId)) continue;
    out.push({
      key: `funfact:${f.herbId}`,
      category: 'funFact',
      title: f.notificationTitle,
      body: f.notificationBody,
      route: routeForCard(f.herbId),
      evidence: `fun-facts.json ${f.herbId}`,
    });
  }
  return out;
}

export function companionCandidates(state: HerbdexState): Candidate[] {
  const out: Candidate[] = [];
  for (const id of Object.keys(state.discoveries).sort()) {
    const herb = getCatalogueEntry(id);
    const stage = stageForState(state, id);
    if (!herb || !stage) continue;
    const hint = nextStageHint(stage);
    if (!hint) continue; // fully grown: nothing true left to say
    out.push({
      key: `companion:${id}:${stage}`,
      category: 'companion',
      title:
        stage === 'sprout'
          ? `\u{1F331} ${herb.commonName} is a sprout in your garden`
          : `\u{1F33F} ${herb.commonName} is growing in your garden`,
      body: `${hint} to help it grow. \u{1FAB4}`,
      route: routeForCard(id),
      evidence: `state: ${id} garden stage ${stage}`,
    });
  }
  return out;
}

export function collectionCandidates(state: HerbdexState): Candidate[] {
  const out: Candidate[] = [];
  const foundPrinted = PRINTED_CARDS.filter((h) => found(state, h.id)).length;
  if (foundPrinted > 0 && foundPrinted < PRINTED_DECK_SIZE) {
    out.push({
      key: `collection:found:${foundPrinted}`,
      category: 'collection',
      title: `\u{1F4D6} ${foundPrinted} of ${PRINTED_DECK_SIZE} cards found`,
      body: `${PRINTED_DECK_SIZE - foundPrinted} to go. Ready for a walk? \u{1F6B6}`,
      route: '/herbdex',
      evidence: `state: ${foundPrinted} printed discoveries`,
    });
  }
  const { xp } = progressFromState(state);
  const field = fieldCardProgress(xp);
  if (field.next && field.remaining > 0) {
    out.push({
      key: `collection:field:${field.next.ordinal}:${field.remaining}`,
      category: 'collection',
      title: '\u{1F3C5} A Field Card is getting close',
      body: `${field.remaining} XP to your next one. \u{1F31F}`,
      route: '/herbdex/research',
      evidence: `fieldCardProgress(${xp})`,
    });
  }
  return out;
}

