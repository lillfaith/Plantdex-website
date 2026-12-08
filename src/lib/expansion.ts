import activeJson from '@/data/active-expansion.json';
import type { Herb } from './types';

/**
 * THE EXPANSION ACTIVATION GATE (cards #57-141, draft collection).
 *
 * Two independent ways a card becomes part of the app, and both are off by default:
 *
 *   NEXT_PUBLIC_EXPANSION=test   a PRIVATE owner-evaluation build includes all 85 draft cards.
 *   src/data/active-expansion.json   a reviewed, per-card list (empty today) for a public wave.
 *
 * A card that is in neither is ABSENT: not in `CATALOGUE`, so no route, no search, no matcher
 * entry, no Seed Shelf eligibility, no research supply, no total. The draft data file is only
 * `require`d behind a literal build-time condition (next.config.ts sets the variable to a
 * literal 'off' unless it is exactly 'test'), so a default bundle does not contain it at all -
 * hiding it behind a screen would still publish it in a JS file.
 *
 * Deno (the edge functions) cannot `require`; scripts/sync-edge-shared.mjs rewrites the one
 * marked line below into a static import and the mode is read from PLANTDEX_EXPANSION.
 */
export type ExpansionMode = 'off' | 'test';

interface DraftFile {
  herbs: Herb[];
  knownCardIssues?: Record<string, string>;
}

function readMode(): ExpansionMode {
  let raw: string | undefined;
  try {
    raw = process.env.NEXT_PUBLIC_EXPANSION;
  } catch {
    raw = undefined;
  }
  if (!raw) {
    try {
      raw = (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env.get(
        'PLANTDEX_EXPANSION',
      );
    } catch {
      raw = undefined;
    }
  }
  return raw === 'test' ? 'test' : 'off';
}

export const EXPANSION_MODE: ExpansionMode = readMode();

const EMPTY_DRAFT: DraftFile = { herbs: [] };

// EDGE-SYNC-MARKER: the next line is rewritten to a static JSON import for Deno.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const DRAFT: DraftFile = process.env.NEXT_PUBLIC_EXPANSION === 'test' ? (require('../data/herbs-expansion.json') as DraftFile) : EMPTY_DRAFT;

/** Ids on the reviewed activation list. Empty for every public build today. */
export const REVIEWED_ACTIVE_IDS: readonly string[] = (activeJson as { ids: string[] }).ids;

const ACTIVE_HERBS = (activeJson as { herbs: Herb[] }).herbs;

/**
 * Taxonomy-hold cards (owner/reviewer ruling pending, TAXONOMY-NOTES.md). Their profiles may be
 * READ in a test build but they are never scan-matchable: the matcher skips them.
 */
export const TAXONOMY_HOLD_IDS: readonly string[] = [
  'mahonia-aquifolium', // #107
  'prosopis-glandulosa', // #116
  'balsamorhiza-sagittata', // #123
  'chamerion-angustifolium', // #124
  'hibiscus-moscheutos', // #126
];

/** Every ACTIVE expansion card, in card-number order. Empty when the gate is closed. */
export const EXPANSION_CARDS: readonly Herb[] = (
  EXPANSION_MODE === 'test' ? (DRAFT.herbs.length ? DRAFT.herbs : ACTIVE_HERBS) : ACTIVE_HERBS
)
  .filter((h) => EXPANSION_MODE === 'test' || REVIEWED_ACTIVE_IDS.includes(h.id))
  .slice()
  .sort((a, b) => a.cardNumber - b.cardNumber);

/** Notes recorded from the staged transcription (printed text kept, never corrected). */
export const EXPANSION_KNOWN_ISSUES: Record<string, string> =
  EXPANSION_MODE === 'test' ? (DRAFT.knownCardIssues ?? {}) : {};

const IDS = new Set(EXPANSION_CARDS.map((h) => h.id));

export function isExpansionCard(id: string): boolean {
  return IDS.has(id);
}

/** True when the card is unreviewed draft content (every expansion card is, until activation signs it off). */
export function isDraftCard(id: string): boolean {
  return IDS.has(id) && !REVIEWED_ACTIVE_IDS.includes(id);
}
