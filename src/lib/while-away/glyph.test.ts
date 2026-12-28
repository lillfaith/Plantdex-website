import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eligibleEvents } from './engine';
import { fixtureContext, fixtureRules } from './fixtures';
import { glyphFor } from './glyph';
import { HOME_PREVIEWS, homePreview, homePreviewForRule, PILOT_RULES } from './rules';

describe('one glyph per row, chosen by the trigger', () => {
  it('maps rain, overcast, sunset and morning to rain, cloud, sunset and sunrise', () => {
    expect(glyphFor('rain_onset')).toBe('rain');
    expect(glyphFor('overcast_onset')).toBe('cloud');
    expect(glyphFor('sunset')).toBe('sunset');
    expect(glyphFor('local_morning')).toBe('sunrise');
    expect(glyphFor(undefined)).toBeNull();
  });

  it('every pilot rule has a glyph', () => {
    for (const rule of PILOT_RULES) expect(glyphFor(rule.trigger), rule.rule_id).not.toBeNull();
  });
});

describe('Home shows no Source line, but the citation stays in the data', () => {
  const panel = readFileSync(join(process.cwd(), 'src/components/while-away/WhileAwayPanel.tsx'), 'utf8');

  it('the panel never renders a source line', () => {
    expect(panel).not.toMatch(/Source:/);
    expect(panel).not.toMatch(/row\.source(Title|Url)/);
    expect(panel).toContain('homePreviewForRule(row.ruleId, row.note)'); // resolved by rule id, so old snapshots pick up new wording
    expect(panel).not.toContain('{row.note}');
    expect(panel).not.toContain('{row.preview}');
  });

  it('every event still carries its rule citation (title and link)', () => {
    const now = Date.parse('2026-12-12T15:00:00Z');
    const owned = [
      { herbId: 'taraxacum-officinale', cardNumber: 1, commonName: 'Dandelion', scientificName: 'Taraxacum officinale', discoveredAt: 0, growthIndex: 1 },
    ];
    const [event] = eligibleEvents({
      owned,
      interval: { id: 'a', start: now - 8 * 3_600_000, end: now },
      context: fixtureContext('sparse', now),
      now,
      rules: fixtureRules('sparse'),
    });
    const rule = PILOT_RULES.find((r) => r.rule_id === event!.ruleId)!;
    expect(event!.sourceTitle).toBe(rule.source_title);
    expect(event!.sourceUrl).toBe(rule.source_url);
    expect(event!.trigger).toBe('rain_onset');
    // The Home line is a short preview; the full note is still in the data.
    expect(event!.note).toBe(rule.notification);
    expect(event!.preview).toBe('Yellow flower heads can close in rain.');
    expect(homePreviewForRule(event!.ruleId, event!.note)).toBe('Yellow flower heads can close in rain.');
    expect(event!.preview.length).toBeLessThan(event!.note.length);
  });

  it('every pilot rule has a concise preview that keeps its qualifier and drops the plant name', () => {
    for (const rule of PILOT_RULES) {
      expect(HOME_PREVIEWS[rule.rule_id], rule.rule_id).toBeDefined();
      const text = homePreview(rule);
      expect(text.length, text).toBeLessThanOrEqual(52);
      expect(text, text).toMatch(/\b(can|often)\b/);
      expect(text.toLowerCase()).not.toContain(rule.plant.toLowerCase());
    }
  });

  it('keeps the four-part order in the markup: headline, then plant name, then the note', () => {
    const headline = panel.indexOf('{row.headline}');
    const name = panel.indexOf('{row.commonName}');
    const note = panel.indexOf('homePreviewForRule(row.ruleId');
    expect(headline).toBeGreaterThan(0);
    expect(name).toBeGreaterThan(headline);
    expect(note).toBeGreaterThan(name);
  });
});

describe('the exact Home descriptions, by rule id', () => {
  const EXPECTED: Record<string, string> = {
    '1-rain_onset-flower': 'Yellow flower heads can close in rain.',
    '1-rain_onset-mature_seed': 'Mature seed parachutes can fold inward when wet.',
    '9-sunset-leaf': 'Heart-shaped leaflets can fold after sunset.',
    '21-local_morning-flower': 'Blue flowers often open in the morning.',
    '73-overcast_onset-flower': 'Its striped flowers can close under clouds.',
    '9-overcast_onset-leaf': 'Heart-shaped leaflets can fold under cloud.',
    '13-rain_onset-flower': 'Tiny white flowers can close in rain.',
    '14-rain_onset-mature_seed': 'Wet seeds can gain a sticky gel coat.',
    '65-local_morning-flower': 'Flowers can open above the water by morning.',
    '73-sunset-flower': 'Striped flowers can fold shut after sunset.',
    '80-sunset-leaf': 'Leaflets can fold together after dusk.',
    '102-overcast_onset-flower': 'Blooms can close early under cloud.',
    '102-sunset-flower': 'Blooms often fold shut after sunset.',
    '126-local_morning-flower': 'A new flower can open by morning.',
  };

  it('serves exactly the supplied text for each rule, and keeps the Dandelion variants separate', () => {
    for (const rule of PILOT_RULES) expect(homePreview(rule), rule.rule_id).toBe(EXPECTED[rule.rule_id]);
    expect(Object.keys(HOME_PREVIEWS).sort()).toEqual(Object.keys(EXPECTED).sort());
    expect(HOME_PREVIEWS['1-rain_onset-flower']).not.toBe(HOME_PREVIEWS['1-rain_onset-mature_seed']);
  });

  it('leaves the full field notes untouched in the rule data', () => {
    expect(PILOT_RULES.find((r) => r.rule_id === '1-rain_onset-flower')!.notification).toBe(
      'Dandelion\u2019s yellow flower heads can close when rain rolls in.',
    );
    for (const rule of PILOT_RULES) expect(rule.notification.length).toBeGreaterThan(homePreview(rule).length - 1);
  });
});
