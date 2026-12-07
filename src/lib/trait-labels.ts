import type { Herb } from './types';
import { findTerm, type GlossaryTerm } from './glossary';

/**
 * Display names for the Healing Traits printed on the cards.
 *
 * `herbs.json` is a faithful transcription of the physical cards and stays untouched; the
 * card prints "Anti-inflam." because it is short on the artwork, and the digital profile has
 * room for the whole word. Only words that are abbreviated or ambiguous on the card are
 * listed. Anything else renders exactly as printed, and `trait-labels.test.ts` fails if a
 * printed trait is abbreviated (ends in a full stop) without an entry here.
 */
export const TRAIT_FULL_NAME: Record<string, string> = {
  'Anti-inflam.': 'Anti-inflammatory',
  'Antimicrob.': 'Antimicrobial',
};

export function traitLabel(printed: string): string {
  return TRAIT_FULL_NAME[printed] ?? printed;
}

/**
 * Glossary entries for the terms on THIS card's back only. A term absent from the card is
 * never returned, and a printed word with no glossary entry gets none (nothing is invented).
 */
export function glossaryForCard(herb: Herb): GlossaryTerm[] {
  const b = herb.back;
  const words = [
    ...b.healingTraits.map(traitLabel),
    ...b.preparations,
    ...b.taste,
    ...b.aromatic,
    ...b.usableParts,
    ...b.compounds,
  ];
  const seen = new Set<string>();
  const out: GlossaryTerm[] = [];
  for (const w of words) {
    const t = findTerm(w);
    if (t && !seen.has(t.id)) {
      seen.add(t.id);
      out.push(t);
    }
  }
  return out;
}
