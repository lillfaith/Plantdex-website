import { describe, expect, it } from 'vitest';
import { PRINTED_CARDS } from './deck';
import { glossaryForCard, traitLabel, TRAIT_FULL_NAME } from './trait-labels';
import { GLOSSARY } from './glossary';

describe('trait labels', () => {
  const traits = new Set(PRINTED_CARDS.flatMap((h) => h.back.healingTraits));

  it('no printed trait renders abbreviated', () => {
    for (const t of traits) expect(traitLabel(t)).not.toMatch(/\.$/);
  });

  it('every mapped key is really printed, and expands rather than shortens', () => {
    for (const [k, v] of Object.entries(TRAIT_FULL_NAME)) {
      expect(traits.has(k)).toBe(true);
      expect(v.length).toBeGreaterThan(k.length - 1);
    }
  });

  it('unmapped traits render exactly as printed', () => {
    expect(traitLabel('Diuretic')).toBe('Diuretic');
  });
});

describe('glossary for a card', () => {
  it('returns only terms that appear on that card', () => {
    for (const herb of PRINTED_CARDS) {
      const b = herb.back;
      const words = [...b.healingTraits.map(traitLabel), ...b.preparations, ...b.taste, ...b.aromatic, ...b.usableParts, ...b.compounds].map((w) => w.toLowerCase());
      for (const t of glossaryForCard(herb)) expect(words).toContain(t.term.toLowerCase());
    }
  });
  it('never offers a glossary term absent from the card', () => {
    const dandelion = PRINTED_CARDS.find((h) => h.id.startsWith('taraxacum'))!;
    const ids = glossaryForCard(dandelion).map((t) => t.id);
    expect(ids.length).toBeLessThan(GLOSSARY.length);
    expect(ids).not.toContain('maceration');
  });
});
