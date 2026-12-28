import { describe, expect, it } from 'vitest';
import { eligibleEvents, type AwayContext, type OwnedCard } from './engine';
import { playerFacingRules, ruleStage } from './rules';
import { HOUR } from './station-weather';

/**
 * EVERY SOLAR RULE THE APP SHIPS REALLY FIRES FOR SOMEBODY WHO OWNS THE PLANT. This is the check that "While you were away" is switched on: for each
 * sunset and morning rule, a player who owns that card (and has a matching stage) and was away across the event gets exactly that note, with no weather needed.
 */
const rules = playerFacingRules(
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (require('./pilot-rules.json').rules as never[]),
).filter((r) => r.trigger === 'sunset' || r.trigger === 'local_morning');

describe('approved solar rules fire for an owner', () => {
  it('ships at least the sunset and morning rules', () => {
    expect(rules.length).toBeGreaterThanOrEqual(7);
  });
  for (const rule of rules) {
    it(`${rule.rule_id} -> a note for ${rule.plant}`, () => {
      // Morning notes live from sunrise+1h until noon; sunset notes from sunset until the next sunrise. Pick a clock inside each window (Georgia, June).
      const now = Date.parse(rule.trigger === 'sunset' ? '2026-06-11T03:30:00Z' : '2026-06-10T14:00:00Z');
      const owned: OwnedCard[] = [{ herbId: rule.plant.toLowerCase().replace(/\W+/g, '-'), cardNumber: rule.card_id, commonName: rule.plant, scientificName: rule.source_taxon, discoveredAt: now - 30 * 24 * HOUR, growthIndex: 0 }];
      const context: AwayContext = {
        regionId: 'us-ga',
        weatherAt: null,
        weather: [],
        stages: [{ herbId: owned[0]!.herbId, stage: ruleStage(rule), taxon: rule.source_taxon, observedAt: now - 24 * HOUR, basis: 'season' }],
      } as AwayContext;
      // Away for the previous 6 hours: it spans the event.
      const rows = eligibleEvents({ owned, interval: { id: 'away', start: now - 6 * HOUR, end: now }, context, now, rules: [rule], basis: 'live' });
      expect(rows.map((r) => r.ruleId)).toContain(rule.rule_id);
    });
  }
});
