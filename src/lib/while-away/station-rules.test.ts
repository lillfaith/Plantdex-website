import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeObservations, stationInfo } from '../../../supabase/functions/weather-observations/nws';
import { eligibleEvents, type AwayContext, type OwnedCard, type StageEvidence } from './engine';
import { fixtureContext } from './fixtures';
import { CALENDAR_RULES } from './regional-calendar';
import { isPlayerFacing, PILOT_RULE_IDS, PILOT_RULES, playerFacingRules, RULE_REVIEWS } from './rules';
import { HOUR, weatherForRules, type StationFeed } from './station-weather';

/**
 * ONE REAL READING SET, USED TWICE. The same real KGVL response (committed fixture) feeds the same existing pilot rule (73, Virginia Spring Beauty,
 * overcast onset -> flower). With every input present it produces one plant update; take away the plant, the verified stage, the region or the weather
 * and the same readings produce nothing. The rule is a draft, so it is passed to the engine the way TEST preview mode does, and never as player-facing.
 */
const REAL = JSON.parse(readFileSync('supabase/functions/weather-observations/fixtures/kgvl-2026-12-13.json', 'utf8'));
const FETCHED = Date.parse('2026-12-13T20:29:35Z');
const readings = normalizeObservations(REAL, FETCHED);
const feed: StationFeed = { station: stationInfo('GA', 'KGVL', 'Gainesville, Gilmer Memorial Airport'), fetchedAt: FETCHED, readings };

/** Three hours after the real 13:45Z onset: it has held the two hours the rule needs and its 6-hour life has not run out. */
const NOW = Date.parse('2026-12-13T17:00:00Z');
const interval = { id: 'away', start: NOW - 8 * HOUR, end: NOW };
const owned: OwnedCard[] = [{ herbId: 'claytonia-virginica', cardNumber: 73, commonName: 'Virginia Spring Beauty', scientificName: 'Claytonia virginica', discoveredAt: NOW - 20 * 24 * HOUR, growthIndex: 0 }];
const flower: StageEvidence = { herbId: 'claytonia-virginica', stage: 'flower', taxon: 'Claytonia virginica', observedAt: NOW - 2 * 24 * HOUR };
const RULE = PILOT_RULES.filter((r) => r.rule_id === '73-overcast_onset-flower');

function run(over: { owned?: OwnedCard[]; stages?: StageEvidence[]; regionId?: string; now?: number; rules?: typeof RULE; interval?: typeof interval } = {}) {
  const now = over.now ?? NOW;
  const context: AwayContext = { regionId: over.regionId ?? 'us-ga', ...weatherForRules(feed, now), stages: over.stages ?? [flower] };
  return eligibleEvents({ owned: over.owned ?? owned, interval: over.interval ?? interval, context, now, rules: over.rules ?? RULE, basis: 'fixture' });
}

describe('the same real readings, with and without what the rule needs', () => {
  it('WITH the owned plant, a verified-looking stage, a supported region and fresh weather: one plant update, in the rule\'s own words', () => {
    const rows = run();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.ruleId).toBe('73-overcast_onset-flower');
    expect(rows[0]!.herbId).toBe('claytonia-virginica');
    expect(rows[0]!.commonName).toBe('Virginia Spring Beauty');
    expect(rows[0]!.at).toBe(Date.parse('2026-12-13T13:45:00Z')); // the real observed onset
    expect(rows[0]!.note.length).toBeGreaterThan(0);
  });

  it('WITHOUT the plant: nothing', () => {
    expect(run({ owned: [] })).toEqual([]);
    expect(run({ owned: [{ ...owned[0]!, herbId: 'taraxacum-officinale', cardNumber: 1, commonName: 'Dandelion', scientificName: 'Taraxacum officinale' }] })).toEqual([]);
  });

  it('WITHOUT the required stage: nothing (no evidence, the wrong stage, another plant\'s stage, or stage evidence that has gone stale)', () => {
    expect(run({ stages: [] })).toEqual([]);
    expect(run({ stages: [{ ...flower, stage: 'leaf' }] })).toEqual([]);
    expect(run({ stages: [{ ...flower, herbId: 'taraxacum-officinale', taxon: 'Taraxacum officinale' }] })).toEqual([]);
    expect(run({ stages: [{ ...flower, taxon: 'Claytonia caroliniana' }] })).toEqual([]);
    expect(run({ stages: [{ ...flower, observedAt: NOW - 22 * 24 * HOUR }] })).toEqual([]);
  });

  it('WITHOUT a supported region: nothing', () => {
    expect(run({ regionId: 'us-ok' })).toEqual([]);
    expect(run({ regionId: '' })).toEqual([]);
  });

  it('WITHOUT fresh weather, or outside the away window: nothing', () => {
    expect(run({ now: NOW + 5 * HOUR, interval: { ...interval, end: NOW + 5 * HOUR } })).toEqual([]); // the readings are now older than the limit
    expect(run({ interval: { ...interval, end: Date.parse('2026-12-13T13:00:00Z') } })).toEqual([]); // the player was back before the onset
    expect(run({ interval: { ...interval, start: Date.parse('2026-12-13T14:00:00Z') } })).toEqual([]); // the player left after it
  });
});

describe('draft rules stay out of the player-facing feed', () => {
  it('exactly the owner-approved rules are player-facing (the pilot rules plus the approved calendar rules), and nothing else can be', () => {
    expect(Object.keys(RULE_REVIEWS).sort()).toEqual([...PILOT_RULE_IDS, ...CALENDAR_RULES.map((r) => r.rule_id)].sort());
    expect(playerFacingRules(PILOT_RULES)).toHaveLength(PILOT_RULES.length);
    expect(isPlayerFacing({ rule_id: '2-not-a-rule' })).toBe(false);
  });

  it('live station mode derives stages from sightings and printed seasons (never mastery); only station-preview supplies the labelled fixture', () => {
    const panel = readFileSync('src/components/while-away/useAwayFeed.ts', 'utf8');
    expect(panel).toContain("? fixtureContext('morning', now).stages");
    expect(panel).toContain('deriveStageEvidence({ owned, sightings, printedSeason');
    // Calendar rules join only through the owner-approved bundle; with no weather feed the live feed offers calendar notes alone.
    expect(panel).toContain('rules: preview ? PILOT_RULES : playerFacingRules(calendarOnly ? CALENDAR_RULES : [...PILOT_RULES, ...CALENDAR_RULES])');
    expect(panel).toContain("basis: preview ? 'fixture' : 'live'");
    // Home carries no diagnostics and no explanation in the weather modes; they live in the plant page's Sources, in the TEST preview build only.
    expect(panel).not.toMatch(/StationDiagnostics|TEST diagnostics|TEST preview|real weather|stationDiagnostics/);
    const sources = readFileSync('src/components/ui/FieldNoteSources.tsx', 'utf8');
    expect(sources).toContain("whileAwayMode() === 'station-preview' && (");
    expect(sources.indexOf('StationDiagnosticsLoader />')).toBeGreaterThan(sources.indexOf("whileAwayMode() === 'station-preview'"));
    expect(sources.match(/<StationDiagnosticsLoader/g)).toHaveLength(1);
    expect(sources).toContain("mode === 'station' ? playerFacingRules(PILOT_RULES) : PILOT_RULES");
    expect(readFileSync('src/lib/while-away/fixtures.ts', 'utf8')).toContain('NOTHING HERE IS LIVE DATA');
  });

  it('the Home row shows the plant\'s update, never the station: no standalone weather card remains', () => {
    const panel = readFileSync('src/components/while-away/WhileAwayPanel.tsx', 'utf8');
    expect(panel).not.toMatch(/data-weather-note|Skies turned overcast|Station \$\{|National Weather Service/);
    expect(() => readFileSync('src/components/while-away/StationPanel.tsx', 'utf8')).toThrow();
  });

  it('a signed fixture context still works the old way (the fixture scenarios are untouched)', () => {
    expect(fixtureContext('morning', NOW).stages.length).toBeGreaterThan(0);
  });
});
