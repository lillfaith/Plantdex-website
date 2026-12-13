import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fieldNotesForCard, isHttps, noteLabel } from './FieldNoteSources';
import { PILOT_RULES } from '@/lib/while-away/rules';

describe('field note sources', () => {
  it('finds every pilot rule for its card and nothing else', () => {
    expect(fieldNotesForCard(1).map((r) => r.rule_id).sort()).toEqual(['1-rain_onset-flower', '1-rain_onset-mature_seed']);
    expect(fieldNotesForCard(9)).toHaveLength(1);
    expect(fieldNotesForCard(2)).toHaveLength(0);
    for (const rule of PILOT_RULES) expect(fieldNotesForCard(rule.card_id)).toContain(rule);
  });
  it('gives every note a distinct label, including the two Dandelion rain notes', () => {
    expect(fieldNotesForCard(1).map(noteLabel).sort()).toEqual(['Flowers in rain', 'Seed heads in rain']);
    expect(PILOT_RULES.map(noteLabel).sort()).toEqual([
      'Flowers in rain', 'Flowers in the morning', 'Flowers under clouds', 'Leaves after sunset', 'Seed heads in rain',
    ]);
  });
  it('every pilot note carries a title and a linkable https source', () => {
    for (const rule of PILOT_RULES) {
      expect(rule.source_title.length).toBeGreaterThan(0);
      expect(isHttps(rule.source_url), rule.rule_id).toBe(true);
    }
    expect(isHttps('javascript:alert(1)')).toBe(false);
    expect(isHttps('not a url')).toBe(false);
  });
  it('is flag-gated and mounted once on the plant page', () => {
    const src = readFileSync(join(__dirname, 'FieldNoteSources.tsx'), 'utf8');
    expect(src).toContain("whileAwayMode() === 'off'");
    expect(src).toContain('rel="noopener noreferrer"');
    const tabs = readFileSync(join(__dirname, '../herbdex/ProfileTabs.tsx'), 'utf8');
    expect(tabs.match(/<FieldNoteSources /g)?.length).toBe(1);
  });
});
