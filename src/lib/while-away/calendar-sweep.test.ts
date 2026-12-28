// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eligibleEvents, HOUR, type AwayContext, type OwnedCard } from './engine';
import { CALENDAR_RECORDS, CALENDAR_RULES, isGenusCard, parseMonthDay, STATE_ZONES, zonedStartOfDay } from './regional-calendar';
import { deriveCalendarContext, stageCaption } from './stage-evidence';
import { homePreview } from './rules';

/**
 * EVERY APPROVED NOTE, EVERY APPROVED WINDOW. The unit tests prove the mechanism on a few records; this proves the SHIPPED DATA, row by row: that each approved rule points
 * at a card the app really has, that the card can match it, and that the real engine offers it (and only it) at the moment its window opens, in the right zone, for the right
 * state, and withholds it in each case it must.
 */
const herbs = (file: string) => {
  const parsed = JSON.parse(readFileSync(file, 'utf8'));
  return (Array.isArray(parsed) ? parsed : parsed.herbs) as { id: string; cardNumber: number; commonName: string; scientificName: string }[];
};
const catalogue = new Map([...herbs('src/data/herbs.json'), ...herbs('src/data/herbs-expansion.json')].map((h) => [h.cardNumber, h]));
const held = new Set(Object.keys(JSON.parse(readFileSync('supabase/functions/_shared/herbdex/expansion-approved.json', 'utf8')).held as object));

function ownedFor(cardNumber: number): OwnedCard {
  const card = catalogue.get(cardNumber)!;
  return { herbId: card.id, cardNumber, commonName: card.commonName, scientificName: card.scientificName, discoveredAt: Date.parse('2020-01-01T00:00:00Z'), growthIndex: 0 };
}
const ctx = (stateCode: string, qualified: Record<string, number> = {}): AwayContext => ({ regionId: `us-${stateCode.toLowerCase()}`, weather: [], weatherAt: null, stages: [], calendar: { stateCode, qualified } });

describe('the shipped calendar data', () => {
  it('has the approved counts, all state-level', () => {
    expect(CALENDAR_RULES).toHaveLength(68);
    expect(CALENDAR_RECORDS).toHaveLength(105);
    expect(new Set(CALENDAR_RECORDS.map((r) => r.region_code)).size).toBe(26);
  });

  it('every approved rule is a real, visible card of that exact species, or a species of a genus card (which then needs a verified sighting)', () => {
    for (const rule of CALENDAR_RULES) {
      const card = catalogue.get(rule.card_id);
      expect(card, rule.rule_id).toBeDefined();
      expect(held.has(card!.id), `${rule.rule_id}: card is held`).toBe(false);
      const exact = card!.scientificName === rule.source_taxon;
      const genus = isGenusCard(card!.scientificName) && card!.scientificName.split(' ')[0] === rule.source_taxon.split(' ')[0];
      expect(exact || genus, `${rule.rule_id}: ${card!.scientificName} vs ${rule.source_taxon}`).toBe(true);
      expect(rule.headline.length, rule.rule_id).toBeGreaterThan(3);
      expect(rule.headline.length, rule.rule_id).toBeLessThanOrEqual(40);
      expect(rule.notification.length, rule.rule_id).toBeLessThanOrEqual(140);
      expect(rule.source_url, rule.rule_id).toMatch(/^https:\/\//);
      expect(homePreview(rule).length, rule.rule_id).toBeGreaterThan(10);
    }
  });

  it('every record has a rule, a zone, a real start and a stage the engine can express', () => {
    const ids = new Set(CALENDAR_RULES.map((r) => r.rule_id));
    for (const rec of CALENDAR_RECORDS) {
      expect(ids.has(rec.rule_id), rec.key).toBe(true);
      expect(STATE_ZONES[rec.region_code], rec.key).toBeDefined();
      expect(parseMonthDay(rec.start_month_day), rec.key).not.toBeNull();
      expect(rec.source_url, rec.key).toMatch(/^https:\/\//);
    }
  });
});

describe('every approved window, through the real engine', () => {
  const YEARS = [2027, 2028]; // a common year and a leap year
  for (const rec of CALENDAR_RECORDS) {
    it(`${rec.key} (${rec.date_precision}${rec.qualified_stage_observation_required_before_firing ? ', needs a sighting' : ''})`, () => {
      const rule = CALENDAR_RULES.find((r) => r.rule_id === rec.rule_id)!;
      const owned = [ownedFor(rule.card_id)];
      const zone = STATE_ZONES[rec.region_code]!;
      const start = parseMonthDay(rec.start_month_day)!;
      const needsSighting = rec.qualified_stage_observation_required_before_firing || isGenusCard(owned[0]!.scientificName);
      for (const year of YEARS) {
        const opens = zonedStartOfDay({ y: year, m: start.m, d: start.d }, zone);
        const now = opens + 12 * HOUR;
        const run = (over: { state?: string; away?: [number, number]; now?: number; qualified?: Record<string, number> }) =>
          eligibleEvents({
            owned,
            interval: { id: 'i', start: (over.away ?? [opens - 20 * HOUR, opens + 10 * HOUR])[0], end: (over.away ?? [opens - 20 * HOUR, opens + 10 * HOUR])[1] },
            context: ctx(over.state ?? rec.region_code, over.qualified ?? { [rule.rule_id]: now - 2 * 24 * HOUR }),
            now: over.now ?? now,
            rules: CALENDAR_RULES,
          });

        const events = run({});
        expect(events, `${rec.key} ${year}`).toHaveLength(1);
        const event = events[0]!;
        expect(event.ruleId).toBe(rule.rule_id);
        expect(event.herbId).toBe(owned[0]!.herbId);
        expect(event.at).toBe(opens); // local midnight of the start day, in the state's own zone
        expect(event.expiresAt).toBeGreaterThan(now);
        expect(event.expiresAt).toBeLessThanOrEqual(opens + rule.ttl_hours * HOUR);
        expect(event.stageBasis).toBe('calendar');
        expect(event.sourceUrl).toBe(rec.source_url);
        const caption = stageCaption(event.stageBasis, event.stageObservedAt, now, event.calendarCaption)!;
        expect(caption).toContain('may be beginning');
        expect(caption).toContain(rec.region_label);

        // Every way it must stay quiet.
        const without = Object.keys(STATE_ZONES).find((code) => !CALENDAR_RECORDS.some((r) => r.rule_id === rule.rule_id && r.region_code === code))!;
        expect(run({ state: without }), `a state with no window for this plant (${without})`).toEqual([]);
        expect(run({ now: opens + rule.ttl_hours * HOUR + HOUR }), 'expired').toEqual([]);
        expect(run({ away: [opens + HOUR, opens + 10 * HOUR] }), 'it opened before this absence began').toEqual([]);
        expect(run({ away: [opens - 30 * HOUR, opens - HOUR] }), 'it has not opened yet').toEqual([]);
        expect(run({ now: opens - 2 * HOUR, away: [opens - 30 * HOUR, opens - 2 * HOUR] }), 'the day before').toEqual([]);
        if (needsSighting) {
          expect(run({ qualified: {} }), 'no sighting').toEqual([]);
          expect(run({ qualified: { [rule.rule_id]: now - 30 * 24 * HOUR } }), 'a stale sighting').toEqual([]);
        }
      }
    });
  }
});

describe('genus cards: only a sighting that named exactly the species carries the note', () => {
  const genusRules = CALENDAR_RULES.filter((r) => isGenusCard(catalogue.get(r.card_id)!.scientificName));
  it('there are four, and none can fire from the card alone', () => {
    expect(genusRules.map((r) => r.card_id).sort((a, b) => a - b)).toEqual([18, 38, 42, 45]);
  });

  const rule = genusRules.find((r) => r.card_id === 18)!; // Blackberry: card "Rubus spp.", rule "Rubus allegheniensis"
  const rec = CALENDAR_RECORDS.find((r) => r.rule_id === rule.rule_id && r.region_code === 'NC')!;
  const owned = ownedFor(18);
  const opens = zonedStartOfDay({ y: 2027, m: 5, d: 1 }, STATE_ZONES.NC!);
  const now = opens + 12 * HOUR;
  const derive = (over: Record<string, unknown>) =>
    deriveCalendarContext({
      owned: [owned],
      sightings: [{ herbId: owned.herbId, growthStage: 'flowering', date: '2027-04-29', observedTaxonName: 'Rubus allegheniensis', observedTaxonRank: 'species', speciesConfidence: 'high', ...over }],
      stateCode: 'NC',
      now,
    });
  const fires = (q: Record<string, number>) =>
    eligibleEvents({ owned: [owned], interval: { id: 'i', start: opens - 20 * HOUR, end: opens + 10 * HOUR }, context: ctx('NC', q), now, rules: [rule] }).length;

  it('fires for a confident species-level sighting of exactly that species', () => {
    expect(rec).toBeDefined();
    expect(Object.keys(derive({}).qualified)).toEqual([rule.rule_id]);
    expect(fires(derive({}).qualified)).toBe(1);
  });

  it('does not fire from the card alone, or for another species, a genus-level answer, a weak answer or the wrong stage', () => {
    expect(fires({})).toBe(0);
    for (const over of [{ observedTaxonName: 'Rubus occidentalis' }, { observedTaxonName: 'Rubus' }, { observedTaxonRank: 'genus' }, { speciesConfidence: 'low' }, { speciesConfidence: 'unresolved' }, { growthStage: 'fruiting' }, { observedTaxonName: undefined }]) {
      expect(Object.keys(derive(over).qualified), JSON.stringify(over)).toEqual([]);
    }
  });
});
