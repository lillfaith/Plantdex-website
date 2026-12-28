import type { Sighting } from '../sightings';
import type { OwnedCard, StageEvidence } from './engine';
import { PILOT_RULES, ruleStage, type FieldStage, type WhileAwayRule } from './rules';
import { CALENDAR_RECORDS, CALENDAR_RULES, isSpeciesOfGenusCard, QUALIFYING_GROWTH, recordFor, SPECIES_RANKS, VERIFIED_CONFIDENCES, type CalendarRecord } from './regional-calendar';

/**
 * WHERE A REAL-WORLD PLANT STAGE COMES FROM, AND HOW SURE IT IS. Garden mastery (sprout, growing, flowering) is game progress and is NEVER read here: a plant the player has mastered
 * is not "in flower" in the field. Three sources, in order of strength:
 *  1. `sighting`: the player logged a sighting of THIS plant in the last 14 days with a growth stage that matches the rule (flowering, seeding, leafing...). It confirms the stage.
 *  2. `regional`: a regional bloom window for the card says it is in flower now. No such data has been supplied yet, so this source is empty; the hook exists so it can be filled and
 *     will then rank flower-specific notes first.
 *  3. `season`: the card's printed season equals the current season. A BROAD HINT only: it says the plant is plausibly at that stage, not that it is. The note stays conditional.
 * Nothing here awards anything, and nothing here is stored.
 */
export type StageBasis = 'sighting' | 'regional' | 'season' | 'fixture' | 'calendar';
export const STAGE_BASIS_RANK: Record<StageBasis, number> = { sighting: 3, regional: 2, calendar: 2, season: 1, fixture: 0 };

/** A recent sighting only confirms a stage for this long. */
export const SIGHTING_MAX_AGE_MS = 14 * 24 * 3_600_000;

/** Regional bloom windows by card id: northern-hemisphere months, 1-12, inclusive, may wrap the year. EMPTY: no regional source has been supplied. */
export const REGIONAL_BLOOM: Readonly<Record<string, { regionId: string; startMonth: number; endMonth: number }>> = Object.freeze({});

export type Season = 'winter' | 'spring' | 'summer' | 'fall';
export function seasonAt(now: number): Season {
  const m = new Date(now).getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'fall';
}

const SIGHTING_STAGES: Record<FieldStage, readonly string[]> = {
  flower: ['flowering', 'budding'],
  mature_seed: ['seeding', 'fruiting'],
  leaf: ['leafing', 'emerging'],
  // Calendar stages: only what a player can honestly log. A fruit record is never confirmed by a flowering sighting, and the reverse.
  fruit: QUALIFYING_GROWTH.fruit!,
  winter_fruit: QUALIFYING_GROWTH.winter_fruit!,
  flower_or_fruit: QUALIFYING_GROWTH.flower_or_fruit!,
};

function inMonthWindow(now: number, start: number, end: number): boolean {
  const m = new Date(now).getMonth() + 1;
  return start <= end ? m >= start && m <= end : m >= start || m <= end;
}

/** Stage evidence for the live feed. `printedSeason` maps a card id to the season printed on it ("autumn" and "fall" are the same). */
export function deriveStageEvidence(opts: {
  owned: readonly OwnedCard[];
  sightings: readonly Pick<Sighting, 'herbId' | 'growthStage' | 'date'>[];
  printedSeason: (herbId: string) => string | undefined;
  regionId: string | null;
  now: number;
  rules?: readonly WhileAwayRule[];
}): StageEvidence[] {
  const { owned, sightings, printedSeason, regionId, now, rules = PILOT_RULES } = opts;
  const out: StageEvidence[] = [];
  const season = seasonAt(now);
  for (const card of owned) {
    const stages = new Set<FieldStage>(rules.filter((r) => r.card_id === card.cardNumber).map(ruleStage));
    for (const stage of stages) {
      const taxon = card.scientificName;
      const seen = sightings
        .filter((s) => s.herbId === card.herbId && s.growthStage && SIGHTING_STAGES[stage].includes(s.growthStage))
        .map((s) => Date.parse(`${s.date}T12:00:00`))
        .filter((t) => Number.isFinite(t) && t <= now && now - t <= SIGHTING_MAX_AGE_MS)
        .sort((a, b) => b - a)[0];
      if (seen !== undefined) {
        out.push({ herbId: card.herbId, stage, taxon, observedAt: seen, basis: 'sighting' });
        continue;
      }
      const bloom = REGIONAL_BLOOM[card.herbId];
      if (stage === 'flower' && bloom && bloom.regionId === regionId && inMonthWindow(now, bloom.startMonth, bloom.endMonth)) {
        out.push({ herbId: card.herbId, stage, taxon, observedAt: now, basis: 'regional' });
        continue;
      }
      const printed = printedSeason(card.herbId)?.toLowerCase().replace('autumn', 'fall');
      if (printed === season) out.push({ herbId: card.herbId, stage, taxon, observedAt: now, basis: 'season' });
    }
  }
  return out;
}

/**
 * What a calendar note may rest on besides its window: for each approved calendar rule whose record says a stage observation is required, the newest sighting
 * (within 14 days) of a growth stage that qualifies it. A rule with no such record contributes nothing. Never reads garden mastery.
 */
export function deriveCalendarContext(opts: {
  owned: readonly OwnedCard[];
  sightings: readonly Pick<Sighting, 'herbId' | 'growthStage' | 'date' | 'observedTaxonName' | 'observedTaxonRank' | 'speciesConfidence'>[];
  stateCode: string | null;
  now: number;
  rules?: readonly WhileAwayRule[];
  records?: readonly CalendarRecord[];
}): { stateCode: string | null; qualified: Record<string, number> } {
  const { owned, sightings, stateCode, now, rules = CALENDAR_RULES, records = CALENDAR_RECORDS } = opts;
  const qualified: Record<string, number> = {};
  if (!stateCode) return { stateCode, qualified };
  for (const rule of rules) {
    const record = recordFor(records, rule, stateCode);
    const card = owned.find((c) => c.cardNumber === rule.card_id);
    const genusCard = !!card && isSpeciesOfGenusCard(card.scientificName, rule.source_taxon);
    if (!record || !card || !(record.qualified_stage_observation_required_before_firing || genusCard)) continue;
    const wanted = QUALIFYING_GROWTH[record.rule_stage] ?? [];
    const seen = sightings
      .filter((s) => s.herbId === card.herbId && s.growthStage && wanted.includes(s.growthStage))
      // A genus card needs the sighting to have named exactly the rule's species, at species rank, with a confident answer.
      .filter((s) => !genusCard || (s.observedTaxonName === rule.source_taxon && SPECIES_RANKS.includes(s.observedTaxonRank ?? '') && VERIFIED_CONFIDENCES.includes(s.speciesConfidence ?? '')))
      .map((s) => Date.parse(`${s.date}T12:00:00`))
      .filter((t) => Number.isFinite(t) && t <= now && now - t <= SIGHTING_MAX_AGE_MS)
      .sort((a, b) => b - a)[0];
    if (seen !== undefined) qualified[rule.rule_id] = seen;
  }
  return { stateCode, qualified };
}

/** The short caption under a note saying how sure the stage is. Always honest about being a hint. */
export function stageCaption(basis: StageBasis | undefined, observedAt: number | undefined, now: number, calendarCaption?: string): string | null {
  if (basis === 'calendar') {
    // The window's own caption always stays: month-level dates never read as an observation, even when a sighting qualified the stage.
    const confirmed = observedAt !== undefined ? ` ${stageCaption('sighting', observedAt, now)}` : '';
    return calendarCaption ? `${calendarCaption}${confirmed}` : null;
  }
  if (basis === 'sighting' && observedAt !== undefined) {
    const days = Math.max(0, Math.floor((now - observedAt) / 86_400_000));
    return days === 0 ? 'Confirmed by your sighting today.' : `Confirmed by your sighting ${days}d ago.`;
  }
  if (basis === 'regional') return 'In bloom now in your region, per regional bloom data.';
  if (basis === 'season') return 'A seasonal hint from the card, not an observation.';
  return null;
}

