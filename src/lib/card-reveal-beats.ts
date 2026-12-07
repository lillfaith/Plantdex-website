/**
 * THE FIRST-FIND REVEAL, AS DATA.
 *
 * Pure: no clock, no storage, no store. The celebration reads this to schedule its beats, and
 * the tests read it to prove the three ways of arriving (full, Skip, reduced motion) land on
 * the IDENTICAL result. The reveal exists only inside `DiscoveryCelebration`, which is mounted
 * only after an authoritative award, so a refusal, a held card or a library lookup has no way
 * to reach it.
 *
 * Beats, in milliseconds from mount:
 *   focus   0-180    the silhouette is outlined and held
 *   turn    180-550  the silhouette turns into the real card
 *   pop     550-900  the plant's sprite pops toward a miniature Garden patch
 *   settle  900-1200 the real XP delta and one relevant counter settle
 *
 * There is no fake waiting: nothing here is a loading state, the result is already known.
 */
export const REVEAL_BEATS = {
  focus: { from: 0, to: 180 },
  turn: { from: 180, to: 550 },
  pop: { from: 550, to: 900 },
  settle: { from: 900, to: 1200 },
} as const;

export type RevealPhase = keyof typeof REVEAL_BEATS | 'done';

export const REVEAL_TOTAL_MS = REVEAL_BEATS.settle.to;

export interface RevealInput {
  readonly awarded: boolean;
  readonly reducedMotion: boolean;
  readonly skipped: boolean;
}

/** The reveal plays only for an award that really happened, with motion welcome and not skipped. */
export function revealPlays(input: RevealInput): boolean {
  return input.awarded && !input.reducedMotion && !input.skipped;
}

/** The phase at a moment. Without a reveal the answer is always `done`: the final result. */
export function phaseAt(elapsedMs: number, input: RevealInput): RevealPhase {
  if (!revealPlays(input)) return 'done';
  for (const phase of ['focus', 'turn', 'pop', 'settle'] as const) {
    if (elapsedMs < REVEAL_BEATS[phase].to) return phase;
  }
  return 'done';
}

/** The end state, named once: what every path lands on. */
export interface RevealResult {
  readonly cardFaceUp: boolean;
  readonly spritePlaced: boolean;
  readonly countersSettled: boolean;
  readonly actionsVisible: boolean;
}

export function resultAt(phase: RevealPhase): RevealResult {
  const past = (p: keyof typeof REVEAL_BEATS) =>
    phase === 'done' || REVEAL_ORDER.indexOf(phase) > REVEAL_ORDER.indexOf(p);
  return {
    cardFaceUp: past('turn') || phase === 'done',
    spritePlaced: past('pop') || phase === 'done',
    countersSettled: phase === 'done',
    // The actions and the final card stay until dismissed; they are never gated on a beat.
    actionsVisible: true,
  };
}
const REVEAL_ORDER: readonly RevealPhase[] = ['focus', 'turn', 'pop', 'settle', 'done'];

/** One haptic per reveal, ever, however many times it is asked for. */
export function createHapticOnce(fire: () => void): () => boolean {
  let fired = false;
  return () => {
    if (fired) return false;
    fired = true;
    fire();
    return true;
  };
}

/** Where "See <Plant> grow" lands. The Garden opens that exact tile. */
export function gardenPlantHref(herbId: string): string {
  return `/garden#plant-${herbId}`;
}

/** The hash a Garden tile answers to, or null for anything else. */
export function plantIdFromHash(hash: string): string | null {
  const match = /^#plant-([a-z0-9-]+)$/.exec(hash);
  return match ? match[1]! : null;
}
