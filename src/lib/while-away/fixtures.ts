import type { AwayContext, StageEvidence, WeatherEpisode } from './engine';
import { HOUR } from './engine';
import { PILOT_RULES, type WhileAwayRule } from './rules';
import { placeFor, solarDaysBetween } from './solar';

/**
 * TEST FIXTURES. NOTHING HERE IS LIVE DATA AND NOTHING HERE IS SHIPPED UNLESS THE FLAG IS `fixture`.
 *
 * No live weather feed and no field-stage source exist yet, so the TEST pilot supplies both from
 * here, relative to `now`, so a scenario behaves the same whenever it is run. Rows built from these
 * carry `basis: 'fixture'`. Species behaviour wording comes from the pilot rules; the rotation
 * scenario uses neutral "TEST" wording because it is about the feed mechanics, not about plants.
 */

export const FIXTURE_REGION = 'us-ga';

export type Scenario = 'evening' | 'morning' | 'rotation' | 'sparse' | 'empty' | 'wrongstage' | 'stale';

export const SCENARIOS: readonly Scenario[] = ['evening', 'morning', 'rotation', 'sparse', 'empty', 'wrongstage', 'stale'];

export function scenarioFromSearch(search: string): { scenario: Scenario; now: number | null } {
  const params = new URLSearchParams(search);
  const wanted = params.get('wa') as Scenario | null;
  const scenario = wanted && SCENARIOS.includes(wanted) ? wanted : 'evening';
  const at = params.get('wa_now');
  const parsed = at ? Date.parse(at) : NaN;
  return { scenario, now: Number.isFinite(parsed) ? parsed : null };
}

const TAXA = {
  dandelion: { herbId: 'taraxacum-officinale', taxon: 'Taraxacum officinale' },
  woodSorrel: { herbId: 'oxalis-stricta', taxon: 'Oxalis stricta' },
  chicory: { herbId: 'cichorium-intybus', taxon: 'Cichorium intybus' },
  springBeauty: { herbId: 'claytonia-virginica', taxon: 'Claytonia virginica' },
} as const;

function stage(key: keyof typeof TAXA, stageName: StageEvidence['stage'], now: number): StageEvidence {
  return { herbId: TAXA[key].herbId, stage: stageName, taxon: TAXA[key].taxon, observedAt: now - 2 * 24 * HOUR };
}

/** The fixture world for a scenario at `now`. */
export function fixtureContext(scenario: Scenario, now: number): AwayContext {
  const rain: WeatherEpisode = { kind: 'rain_onset', startsAt: now - 2 * HOUR, hours: 1 };
  const place = placeFor(FIXTURE_REGION)!;
  const today = solarDaysBetween(now, now, place).find((d) => now >= d.sunrise - 12 * HOUR && now <= d.sunset + 12 * HOUR);
  const morningStart = (today?.sunrise ?? now - 4 * HOUR) + 1.2 * HOUR;
  const overcast: WeatherEpisode = { kind: 'overcast_onset', startsAt: morningStart, hours: 3 };
  const base: AwayContext = { regionId: FIXTURE_REGION, weather: [], weatherAt: now - HOUR, stages: [] };
  switch (scenario) {
    case 'evening':
      return { ...base, weather: [rain], stages: [stage('woodSorrel', 'leaf', now), stage('dandelion', 'flower', now)] };
    case 'morning':
      return {
        ...base,
        weather: [{ ...rain, startsAt: now - HOUR }, overcast],
        stages: [stage('chicory', 'flower', now), stage('springBeauty', 'flower', now), stage('dandelion', 'flower', now)],
      };
    case 'rotation':
      return {
        ...base,
        weather: [rain],
        stages: (Object.keys(TAXA) as (keyof typeof TAXA)[]).map((key) => stage(key, 'flower', now)),
      };
    case 'sparse':
      return { ...base, weather: [rain], stages: [stage('dandelion', 'flower', now)] };
    case 'wrongstage':
      // Dandelion is only a mature seed, so the flower rule must not fire; its seed rule does.
      return { ...base, weather: [rain], stages: [stage('dandelion', 'mature_seed', now)] };
    case 'stale':
      return { ...base, weather: [rain], weatherAt: now - 9 * HOUR, stages: [stage('dandelion', 'flower', now)] };
    case 'empty':
    default:
      return { ...base };
  }
}

/**
 * Rotation needs four species eligible at once, which the real pilot cannot do (its sunset and
 * morning windows never overlap). So the rotation scenario clones the pilot's rain rule onto four
 * species, with neutral TEST wording. These rows exist only in this scenario.
 */
export function fixtureRules(scenario: Scenario): readonly WhileAwayRule[] {
  if (scenario !== 'rotation') return PILOT_RULES;
  const rain = PILOT_RULES.find((r) => r.rule_id === '1-rain_onset-flower')!;
  const species: { card_id: number; plant: string; taxon: string }[] = [
    { card_id: 1, plant: 'Dandelion', taxon: 'Taraxacum officinale' },
    { card_id: 9, plant: 'Wood Sorrel', taxon: 'Oxalis stricta' },
    { card_id: 21, plant: 'Chicory', taxon: 'Cichorium intybus' },
    { card_id: 73, plant: 'Virginia Spring Beauty', taxon: 'Claytonia virginica' },
  ];
  return species.map((s, index) => ({
    ...rain,
    rule_id: `${s.card_id}-rain_onset-flower`,
    card_id: s.card_id,
    plant: s.plant,
    catalog_taxon: s.taxon,
    source_taxon: s.taxon,
    priority: (index === 0 ? 5 : 4) as 4 | 5,
    headline: `TEST feed row: ${s.plant}`,
    notification: 'TEST fixture row for the refresh rotation. It says nothing about the plant.',
    source_title: 'TEST fixture',
    source_url: 'https://plantdex.online/',
  }));
}
