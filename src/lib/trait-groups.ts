import type { Herb } from './types';

/**
 * THE COLLECTION'S "TRADITIONAL USE" FILTER. A card prints its own healing-trait words ("Anti-inflam.", "Skin-soothing", "Gut support"), and
 * a filter with one button per printed word would have 60 buttons that mostly say the same thing. So related words are GROUPED under one button:
 * a card matches a group when ANY of its printed traits is one of the group's listed phrases.
 *
 * The groups only organise the words the cards already print; they claim nothing about any plant. Every printed phrase must sit in at least one
 * group (a test fails if a new card prints a word no group knows), and a phrase may sit in more than one group where it honestly belongs to both
 * ("Antiseptic" is both a wound and an antimicrobial word). Matching ignores case, and treats the card's own abbreviations ("Anti-inflam.",
 * "Antimicrob.") as the same word as the spelled-out form.
 *
 * It is shown for FOUND cards only: filtering the whole deck by a trait would tell a player which unfound plants carry it.
 */
export interface TraitGroup {
  id: string;
  label: string;
  /** Printed phrases, lowercase. */
  terms: readonly string[];
}

export const TRAIT_GROUPS: readonly TraitGroup[] = [
  { id: 'digestive', label: 'Digestive', terms: ['digestive support', 'gut support', 'appetite support', 'nausea aid', 'mild laxative', 'laxative', 'prebiotic'] },
  { id: 'anti-inflammatory', label: 'Anti-inflammatory', terms: ['anti-inflam.', 'anti-inflammatory', 'soothing'] },
  { id: 'skin', label: 'Skin & wounds', terms: ['skin care', 'skin-soothing', 'skin support', 'wound support', 'wound aid', 'itch relief', 'drawing', 'antiseptic', 'keratin support'] },
  { id: 'astringent', label: 'Astringent', terms: ['astringent'] },
  { id: 'circulation', label: 'Circulation & blood', terms: ['circulatory', 'blood purification', 'lymphatic support'] },
  { id: 'urinary', label: 'Urinary & diuretic', terms: ['diuretic', 'mild diuretic', 'urinary support'] },
  { id: 'fever', label: 'Fever & cooling', terms: ['fever aid', 'cooling'] },
  { id: 'immune', label: 'Immune & antimicrobial', terms: ['immune boost', 'antimicrobial', 'antimicrob.', 'antiviral', 'anti-fungal', 'antiseptic'] },
  { id: 'respiratory', label: 'Respiratory', terms: ['respiratory support', 'respiratory', 'expectorant', 'allergy support', 'allergy aid'] },
  { id: 'liver', label: 'Liver & detox', terms: ['liver support', 'detoxifying', 'blood purification'] },
  { id: 'calming', label: 'Calming & sleep', terms: ['calming', 'nervous system', 'nervous system aid', 'sleep support', 'anti-anxiety', 'mood aid', 'mood support', 'headache support'] },
  { id: 'pain', label: 'Pain & joints', terms: ['pain relief', 'pain-relief', 'joint support', 'bone support', 'headache support'] },
  { id: 'nutrient', label: 'Nutrient-rich', terms: ['nutrient-rich', 'mineral-rich', 'vitamin-rich', 'antioxidant'] },
  { id: 'hormonal', label: 'Hormonal & metabolic', terms: ['glucose regulation', 'hormone support', 'menstrual support', 'menopause aid'] },
  { id: 'oral', label: 'Oral health', terms: ['oral health'] },
];

export type TraitGroupId = (typeof TRAIT_GROUPS)[number]['id'];

const norm = (value: string) => value.trim().toLowerCase();

export function groupById(id: string): TraitGroup | undefined {
  return TRAIT_GROUPS.find((group) => group.id === id);
}

/** True when any printed healing trait of the card belongs to the group. */
export function matchesTraitGroup(herb: Pick<Herb, 'back'>, id: string): boolean {
  const group = groupById(id);
  if (!group) return false;
  return herb.back.healingTraits.some((trait) => group.terms.includes(norm(trait)));
}

/** Printed phrases no group lists (should always be empty; a test holds it there). */
export function ungroupedTraits(herbs: readonly Pick<Herb, 'back'>[]): string[] {
  const known = new Set(TRAIT_GROUPS.flatMap((group) => group.terms));
  return [...new Set(herbs.flatMap((herb) => herb.back.healingTraits.map(norm)).filter((trait) => !known.has(trait)))].sort();
}
