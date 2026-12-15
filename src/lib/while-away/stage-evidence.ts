import type { Sighting } from '../sightings';
import type { OwnedCard, StageEvidence } from './engine';
import { PILOT_RULES, ruleStage, type FieldStage, type WhileAwayRule } from './rules';

/**
 * WHERE A REAL-WORLD PLANT STAGE COMES FROM, AND HOW SURE IT IS. Garden mastery (sprout, growing, flowering) is game progress and is NEVER read here: a plant the player has mastered
 * is not "in flower" in the field. Three sources, in order of strength:
 *  1. `sighting`: the player logged a sighting of THIS plant in the last 14 days with a growth stage that matches the rule (flowering, seeding, leafing...). It confirms the stage.
 *  2. `regional`: a regional bloom window for the card says it is in flower now. No such data has been supplied yet, so this source is empty; the hook exists so it can be filled and
 *     will then rank flower-specific notes first.
 *  3. `season`: the card's printed season equals the current season. A BROAD HINT only: it says the plant is plausibly at that stage, not that it is. The note stays conditional.
 * Nothing here awards anything, and nothing here is stored.
 */
export type StageBasis = 'sighting' | 'regional' | 'season' | 'fixture';
export const STAGE_BASIS_RANK: Record<StageBasis, number> = { sighting: 3, regional: 2, season: 1, fixture: 0 };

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

/** The short caption under a note saying how sure the stage is. Always honest about being a hint. */
export function stageCaption(basis: StageBasis | undefined, observedAt: number | undefined, now: number): string | null {
  if (basis === 'sighting' && observedAt !== undefined) {
    const days = Math.max(0, Math.floor((now - observedAt) / 86_400_000));
    return days === 0 ? 'Confirmed by your sighting today.' : `Confirmed by your sighting ${days}d ago.`;
  }
  if (basis === 'regional') return 'In bloom now in your region, per regional bloom data.';
  if (basis === 'season') return 'A seasonal hint from the card, not an observation.';
  return null;
}

