import activeJson from '@/data/active-expansion.json';
import type { Herb } from './types';

/**
 * THE EXPANSION ACTIVATION GATE (cards #57-141, collection-02 placeholder).
 *
 * Three build modes, selected by NEXT_PUBLIC_EXPANSION (Deno: the PLANTDEX_EXPANSION secret, else the
 * `_shared/herbdex/expansion-mode.json` default, which is committed as "off" and is rewritten to "active" only by
 * a TEST deploy - the project's access token has no permission to write function secrets):
 *
 *   off     (default)  the public build. No expansion card, route, asset, id or synonym exists.
 *   test               a PRIVATE review build: all 85 cards; unapproved ones carry a draft banner.
 *   active             the owner-approved cards (src/data/expansion-approved.json) are real,
 *                      camera-discoverable collectibles with no draft banner; held ones are
 *                      absent. Used for the TEST Supabase project build.
 *
 * PUBLIC ACTIVATION, LATER, IS ONE DECISION: after the owner's separate production approval,
 * build the public site with NEXT_PUBLIC_EXPANSION=active (deploy workflow env), set the
 * PLANTDEX_EXPANSION=active function secret, redeploy herbdex-action / identify-plant /
 * seed-packet, and apply the eligible-cards ids on production. Until then the default build
 * is unchanged.
 *
 * `src/data/active-expansion.json` is the older per-card wave list (empty). It is still honoured
 * in every mode, but nothing is in it today.
 *
 * The data files are only `require`d behind a literal build-time condition (next.config.ts sets
 * the variable to a literal 'off' unless it is exactly 'test' or 'active'), so a default bundle
 * does not contain them at all - hiding them behind a screen would still publish them in a JS file.
 *
 * Deno (the edge functions) cannot `require`; scripts/sync-edge-shared.mjs rewrites the marked
 * lines below into static imports and the mode is read from PLANTDEX_EXPANSION.
 */
export type ExpansionMode = 'off' | 'test' | 'active';

interface DraftFile {
  herbs: Herb[];
  knownCardIssues?: Record<string, string>;
}

interface ApprovalFile {
  revision?: string;
  ids: string[];
  held?: Record<string, string>;
  matcherHold?: string[];
  synonyms?: Record<string, { herbId: string; source: string }>;
  levels?: { level: number; name: string; minXp: number }[];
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
  // EDGE-SYNC-MARKER: mode default (Deno only; rewritten to read ./expansion-mode.json, a build-time constant for TEST deploys).
  return raw === 'test' || raw === 'active' ? raw : 'off';
}

export const EXPANSION_MODE: ExpansionMode = readMode();

const EMPTY_DRAFT: DraftFile = { herbs: [] };
const EMPTY_APPROVAL: ApprovalFile = { ids: [] };

// EDGE-SYNC-MARKER: the next two data lines are rewritten to static JSON imports for Deno.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const DRAFT: DraftFile = process.env.NEXT_PUBLIC_EXPANSION === 'test' || process.env.NEXT_PUBLIC_EXPANSION === 'active' ? (require('../data/herbs-expansion.json') as DraftFile) : EMPTY_DRAFT;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const APPROVAL: ApprovalFile = process.env.NEXT_PUBLIC_EXPANSION === 'test' || process.env.NEXT_PUBLIC_EXPANSION === 'active' ? (require('../data/expansion-approved.json') as ApprovalFile) : EMPTY_APPROVAL;

/** Ids on the reviewed activation list. Empty for every public build today. */
export const REVIEWED_ACTIVE_IDS: readonly string[] = (activeJson as { ids: string[] }).ids;

const ACTIVE_HERBS = (activeJson as { herbs: Herb[] }).herbs;

/** Owner-approved ids (OWNER-APPROVAL.md). Empty unless the build is `test` or `active`. */
export const APPROVED_EXPANSION_IDS: readonly string[] = APPROVAL.ids;

/** Held cards and the reason each one is held (empty unless `test` or `active`). */
export const HELD_EXPANSION: Readonly<Record<string, string>> = APPROVAL.held ?? {};

/**
 * Cards the matcher never reaches: printed name and authorities disagree with no single
 * documented synonym to anchor on. Readable in a `test` build; absent in `active`. Empty by default.
 */
export const TAXONOMY_HOLD_IDS: readonly string[] = APPROVAL.matcherHold ?? [];

/**
 * Documented nomenclatural synonyms for approved cards (TAXONOMY-NOTES.md), species scope only,
 * keyed by normalised provider name. Empty in a default build. The matcher uses an entry only
 * when its card is actually in the catalogue.
 */
export const EXPANSION_SYNONYMS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(APPROVAL.synonyms ?? {}).map(([name, v]) => [name, v.herbId]),
);

/**
 * Level-ladder levels appended above the existing top while expansion cards exist (PROPOSED values, owner to confirm).
 * Empty in a default build, so the public bundle carries neither the numbers nor the names.
 */
export const EXPANSION_LEVEL_EXTENSION: readonly { level: number; name: string; minXp: number }[] = APPROVAL.levels ?? [];

/** Every ACTIVE expansion card, in card-number order. Empty when the gate is closed. */
export const EXPANSION_CARDS: readonly Herb[] = (
  EXPANSION_MODE === 'test'
    ? DRAFT.herbs.length
      ? DRAFT.herbs
      : ACTIVE_HERBS
    : EXPANSION_MODE === 'active'
      ? DRAFT.herbs.filter((h) => APPROVAL.ids.includes(h.id))
      : ACTIVE_HERBS
)
  .filter((h) => EXPANSION_MODE !== 'off' || REVIEWED_ACTIVE_IDS.includes(h.id))
  .slice()
  .sort((a, b) => a.cardNumber - b.cardNumber);

/** Notes recorded from the staged transcription (printed text kept, never corrected). */
export const EXPANSION_KNOWN_ISSUES: Record<string, string> =
  EXPANSION_MODE !== 'off' ? (DRAFT.knownCardIssues ?? {}) : {};

const IDS = new Set(EXPANSION_CARDS.map((h) => h.id));

export function isExpansionCard(id: string): boolean {
  return IDS.has(id);
}

/** True when the card is unreviewed draft content (every expansion card is, until activation signs it off). */
export function isDraftCard(id: string): boolean {
  return IDS.has(id) && !REVIEWED_ACTIVE_IDS.includes(id) && !APPROVED_EXPANSION_IDS.includes(id);
}
