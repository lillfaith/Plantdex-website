import { describe, expect, it } from 'vitest';
import { eligibleEvents, HOUR, type OwnedCard } from './engine';
import { PILOT_RULES, playerFacingRules } from './rules';
import { deriveStageEvidence, stageCaption, seasonAt } from './stage-evidence';
import { readFileSync } from 'node:fs';

const card = (cardNumber: number, herbId: string, commonName: string, scientificName: string, growthIndex = 0): OwnedCard => ({ herbId, cardNumber, commonName, scientificName, discoveredAt: Date.parse('2026-01-01T00:00:00Z'), growthIndex });
const CHICORY = card(21, 'cichorium-intybus', 'Chicory', 'Cichorium intybus');
const DANDELION = card(1, 'taraxacum-officinale', 'Dandelion', 'Taraxacum officinale');
const SEASON: Record<string, string> = { 'cichorium-intybus': 'summer', 'taraxacum-officinale': 'summer', 'oxalis-stricta': 'spring' };
const printedSeason = (id: string) => SEASON[id];
const JULY = Date.parse('2026-07-15T14:00:00Z');
const DEC = Date.parse('2026-12-12T15:00:00Z');

describe('real-world stage evidence', () => {
  it('a printed season is a broad hint, and only in that season', () => {
    const summer = deriveStageEvidence({ owned: [CHICORY], sightings: [], printedSeason, regionId: 'us-ga', now: JULY });
    expect(summer.map((e) => [e.stage, e.basis])).toEqual([['flower', 'season']]);
    expect(deriveStageEvidence({ owned: [CHICORY], sightings: [], printedSeason, regionId: 'us-ga', now: DEC })).toEqual([]);
    expect(seasonAt(DEC)).toBe('winter');
  });
  it('a recent sighting with a matching growth stage confirms it, and outranks the hint; an old or mismatched one does not', () => {
    const base = { owned: [CHICORY], printedSeason, regionId: 'us-ga', now: JULY };
    const fresh = deriveStageEvidence({ ...base, sightings: [{ herbId: 'cichorium-intybus', growthStage: 'flowering', date: '2026-07-12' }] });
    expect(fresh[0]!.basis).toBe('sighting');
    expect(deriveStageEvidence({ ...base, sightings: [{ herbId: 'cichorium-intybus', growthStage: 'flowering', date: '2026-06-01' }] })[0]!.basis).toBe('season');
    expect(deriveStageEvidence({ ...base, sightings: [{ herbId: 'cichorium-intybus', growthStage: 'dormant', date: '2026-07-12' }] })[0]!.basis).toBe('season');
    expect(deriveStageEvidence({ ...base, sightings: [{ herbId: 'taraxacum-officinale', growthStage: 'flowering', date: '2026-07-12' }] })[0]!.basis).toBe('season');
  });
  it('a sighting can confirm a stage out of printed season (a winter dandelion in flower)', () => {
    const ev = deriveStageEvidence({ owned: [DANDELION], sightings: [{ herbId: 'taraxacum-officinale', growthStage: 'flowering', date: '2026-12-10' }], printedSeason, regionId: 'us-ga', now: DEC });
    expect(ev.some((e) => e.stage === 'flower' && e.basis === 'sighting')).toBe(true);
  });
  it('garden mastery never changes it', () => {
    const mastered = { ...CHICORY, growthIndex: 2 };
    const a = deriveStageEvidence({ owned: [CHICORY], sightings: [], printedSeason, regionId: 'us-ga', now: DEC });
    const b = deriveStageEvidence({ owned: [mastered], sightings: [], printedSeason, regionId: 'us-ga', now: DEC });
    expect(b).toEqual(a);
    const src = readFileSync('src/lib/while-away/stage-evidence.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(src).not.toMatch(/growthIndex|stageForState|mastered|herbdex-reducer|progression/);
  });
  it('feeds the real engine: a summer morning produces the approved chicory note, tagged as a season hint; December produces none', () => {
    const rules = playerFacingRules(PILOT_RULES);
    const interval = { id: 'x', start: JULY - 10 * HOUR, end: JULY };
    const run = (now: number, stages: ReturnType<typeof deriveStageEvidence>) =>
      eligibleEvents({ owned: [CHICORY], interval: { ...interval, start: now - 10 * HOUR, end: now }, context: { regionId: 'us-ga', weather: [], weatherAt: now, stages }, now, rules, basis: 'live' });
    const july = run(JULY, deriveStageEvidence({ owned: [CHICORY], sightings: [], printedSeason, regionId: 'us-ga', now: JULY }));
    expect(july.map((e) => [e.ruleId, e.stageBasis])).toEqual([['21-local_morning-flower', 'season']]);
    expect(run(DEC, deriveStageEvidence({ owned: [CHICORY], sightings: [], printedSeason, regionId: 'us-ga', now: DEC }))).toEqual([]);
  });
  it('captions are honest about how sure the stage is', () => {
    expect(stageCaption('season', JULY, JULY)).toMatch(/hint.*not an observation/i);
    expect(stageCaption('sighting', JULY - 3 * 86_400_000, JULY)).toBe('Confirmed by your sighting 3d ago.');
    expect(stageCaption('fixture', JULY, JULY)).toBeNull();
  });
});

import { rainOnsets, type SkyReading } from './station-weather';
describe('rain onsets from station readings', () => {
  const H = 3_600_000;
  const t0 = Date.parse('2026-07-15T10:00:00Z');
  const r = (h: number, rain?: true): SkyReading => ({ t: t0 + h * H, sky: 'broken', ...(rain ? { rain } : {}) });
  const range = { from: t0 - 100 * H, to: t0 + 100 * H };
  it('finds the first rain after a dry reading, once per spell', () => {
    expect(rainOnsets([r(0), r(1, true), r(2, true), r(3)], range)).toEqual([t0 + H]);
  });
  it('never invents an onset without an earlier dry reading or across a long gap', () => {
    expect(rainOnsets([r(0, true), r(1, true)], range)).toEqual([]);
    expect(rainOnsets([r(0), r(5, true)], range)).toEqual([]);
  });
});
