/**
 * FIRST FIND, SCAN SIDE. Pure copy and decisions: no DOM, no network, no store, no reducer.
 *
 * Nothing here awards anything. `earned` is true ONLY for a `confirmed-new` outcome, and that
 * is reached ONLY from an authoritative award (the claim said `claimed` and `discover()`
 * returned `awarded`). Every other outcome reports a truthful next step and no earned status.
 * Imports no progression module; `scan-first-find.test.ts` pins that.
 */
import type { ClaimResult } from './scan-capture-session';
import type { ScanAllowance } from './scan-allowance';

/** The one sentence that says when a find counts. */
export const FIND_COUNTS_RULE =
  'A find counts when you take the photo with the in-app camera, sign in, and confirm a match with a Plantdex card.';

/** The limit is a LIMIT, not a goal, and carries its real numbers. */
export function allowanceLine(a: Pick<ScanAllowance, 'left' | 'limit'>): string {
  return `Daily limit: ${a.left} of ${a.limit} scans left`;
}

export const LIBRARY_PATH = {
  label: 'Identify from library \u00b7 Identify only',
  note: 'A photo from your library can suggest what a plant is. It cannot collect a card.',
} as const;

export const ADD_ANGLE = 'Add another angle';

// --- sign in -----------------------------------------------------------------------------

import { sanitizeReturnTo, validTarget, withReturnTo as withReturnToValidated } from './return-to';

/** Validated by the coordinator's `return-to.ts`: app routes only, never an arbitrary path. */
export const safeReturnPath = sanitizeReturnTo;
export function withReturnTo(path: string, target: string | null | undefined): string {
  return withReturnToValidated(path, target);
}

/**
 * The sign-in link from the scan screen. A TRACKED TARGET (a quest or card the player came for)
 * rides along as `target` for display on return; it is never part of a request, a ranking or a
 * claim. Only the scan path itself is a return destination.
 */
export function signInHref(target?: string | null): string {
  const base = withReturnTo('/account', '/scan');
  // DISPLAY-ONLY herb id, validated against the catalogue; never part of any request.
  const raw = target?.startsWith('/herbdex/') ? target.slice('/herbdex/'.length).replace(/\/$/, '') : target;
  const safe = validTarget(raw ?? null);
  return safe ? `${base}&target=${encodeURIComponent(safe)}` : base;
}

export interface CollectGate {
  /** Visible heading line of the collect area. */
  primary: string;
  /** A real link, or null when the player can already collect. */
  signInHref: string | null;
  identifyOnly: boolean;
  /** Always offered: no account needed. */
  browseHref: string;
  browseLabel: string;
}

export function collectGate(input: { signedIn: boolean; target?: string | null }): CollectGate {
  return input.signedIn
    ? { primary: FIND_COUNTS_RULE, signInHref: null, identifyOnly: false, browseHref: '/herbdex', browseLabel: 'Browse cards' }
    : {
        primary: 'Sign in to collect',
        signInHref: signInHref(input.target),
        identifyOnly: true,
        browseHref: '/herbdex',
        browseLabel: 'Browse cards',
      };
}

// --- outcomes ----------------------------------------------------------------------------

export type ScanOutcomeKind =
  | 'pending'
  | 'rejected'
  | 'offline'
  | 'timeout'
  | 'library'
  | 'signed-out'
  | 'weak'
  | 'ambiguous'
  | 'unsupported'
  | 'repeat'
  | 'refused'
  | 'confirmed-new';

export interface OutcomeNotice {
  kind: ScanOutcomeKind;
  heading: string;
  body: string;
  /** The ONE next step. */
  next: 'wait' | 'retry' | 'camera' | 'sign-in' | 'angle' | 'shelf' | 'open-card' | 'none';
  nextLabel: string | null;
  /** True only for an authoritative new award. */
  earned: boolean;
}

const N = (
  kind: ScanOutcomeKind,
  heading: string,
  body: string,
  next: OutcomeNotice['next'],
  nextLabel: string | null,
): OutcomeNotice => ({ kind, heading, body, next, nextLabel, earned: false });

const TABLE: Record<Exclude<ScanOutcomeKind, 'confirmed-new' | 'unsupported'>, OutcomeNotice> = {
  pending: N('pending', 'Checking your photo', 'Nothing has been recorded yet. This usually takes a few seconds.', 'wait', null),
  rejected: N('rejected', 'That did not go through', 'The service did not accept this scan. Nothing was recorded or unlocked.', 'retry', 'Retry'),
  offline: N('offline', 'No connection', 'Nothing was sent or recorded. Check your connection and retry.', 'retry', 'Retry'),
  timeout: N('timeout', 'That took too long', 'We did not get an answer in time. Nothing was unlocked. Retrying checks first whether this scan was already recorded.', 'retry', 'Retry'),
  library: N('library', 'Identification only', 'This observation includes a library photo, so it can suggest a plant but cannot unlock a card.', 'camera', 'Take a photo with the camera'),
  'signed-out': N('signed-out', 'Sign in to collect', 'You can identify plants without an account. Collecting a card needs an account and an in-app camera photo. This result will not be added after you sign in; take a new photo then.', 'sign-in', 'Sign in to collect'),
  weak: N('weak', 'We need a clearer photo', 'The match was too uncertain to unlock a card. A clearer photo or another angle can help. It is a suggestion, not an answer.', 'angle', 'Try another angle'),
  ambiguous: N('ambiguous', 'Several possible plants', 'More than one plant fits this photo. Compare them, or say none match. You do not have to pick one.', 'angle', 'Try another angle'),
  repeat: N('repeat', 'Already in your collection', 'You already hold this card, so nothing new was added. Open it to see what is left to learn.', 'open-card', 'Open the card'),
  refused: N('refused', 'Not recorded', 'This find could not be recorded, so nothing was unlocked.', 'retry', 'Retry'),
};

export function outcomeNotice(kind: ScanOutcomeKind, opts: { shelfEligible?: boolean } = {}): OutcomeNotice {
  if (kind === 'confirmed-new') {
    return { kind, heading: 'Card unlocked', body: 'Your find was recorded.', next: 'open-card', nextLabel: 'Open the card', earned: true };
  }
  if (kind === 'unsupported') {
    return opts.shelfEligible
      ? N('unsupported', 'This plant does not have a PlantDex card yet', 'Plantdex has no card for this species. You can keep it on your Seed Shelf. It earns no XP.', 'shelf', 'Save to Seed Shelf')
      : N('unsupported', 'This plant does not have a PlantDex card yet', 'Plantdex has no card for this, and it cannot go on the Seed Shelf. Nothing was recorded.', 'none', null);
  }
  return TABLE[kind];
}

/**
 * Maps a claim answer to what the player is told. `already_claimed` and `already_held` mean
 * the card is already theirs: a `repeat`, never a counterfeit new award.
 */
export function outcomeFromClaim(claim: ClaimResult | null): ScanOutcomeKind {
  if (!claim) return 'refused';
  if (claim.ok) return claim.status === 'claimed' ? 'confirmed-new' : 'repeat';
  if (claim.code === 'network') return 'offline';
  if (claim.code === 'not_signed_in') return 'signed-out';
  if (claim.code === 'receipt_ineligible') return 'weak';
  return 'refused';
}

/**
 * A refusal always wins over a success: if any layer refused, report the refusal.
 */
export function resolveOutcome(parts: { refusal?: ScanOutcomeKind | null; success?: ScanOutcomeKind | null }): ScanOutcomeKind | null {
  return parts.refusal ?? parts.success ?? null;
}

/**
 * Before replaying a failed or timed-out confirm, consult DURABLE state: if the capture
 * session or claim already shows the card as held or claimed, do not replay.
 */
export function reconcileBeforeReplay(input: { durable: 'claimed' | 'held' | 'none' | 'unknown' }): 'already-owned' | 'replay' | 'hold' {
  if (input.durable === 'claimed' || input.durable === 'held') return 'already-owned';
  if (input.durable === 'unknown') return 'hold';
  return 'replay';
}

/** Single-flight guard: a second tap while one is running (or after it succeeded) is a no-op. */
export function createSingleFlight() {
  let running = false;
  const done = new Set<string>();
  return {
    /** Returns false when the call must be ignored. `key` is per account + scan + card. */
    begin(key: string): boolean {
      if (running || done.has(key)) return false;
      running = true;
      return true;
    },
    end(key: string, succeeded: boolean): void {
      running = false;
      if (succeeded) done.add(key);
    },
    handled: (key: string) => done.has(key),
  };
}

/** Review actions. Never pressure a guess. */
export const REVIEW_ACTIONS = [
  { id: 'none-match', label: 'None match' },
  { id: 'another-angle', label: 'Try another angle' },
  { id: 'retry', label: 'Retry' },
] as const;

export const SUGGESTION_LINE = 'These are suggestions from a photograph, not an identification.';

/** Provider shown in consent: from public config when the client can know it, else null. */
export function configuredProviderName(env: string | undefined): string | null {
  if (env === 'plantid') return 'Plant.id (by Kindwise)';
  if (env === 'plantnet') return 'Pl@ntNet';
  return null;
}

/**
 * Which outcome a confirm attempt ended in, from the SAME inputs `decideConfirm` read. Refusal
 * wins (`resolveOutcome`): a blocked decision is never reported as a success, and a claim that
 * is not ok is never reported as an award. `null` means a fresh authoritative award, which the
 * celebration and `ScanOutcome` already tell.
 */
export function confirmOutcomeKind(input: {
  allow: boolean;
  channel: 'collect' | 'lookup' | 'unspecified';
  signedIn: boolean;
  wasHeld: boolean;
  lowScore: boolean;
  claim: ClaimResult | null;
}): ScanOutcomeKind | null {
  let refusal: ScanOutcomeKind | null = null;
  if (!input.allow) {
    if (input.channel !== 'collect') refusal = 'library';
    else if (!input.signedIn) refusal = 'signed-out';
    else if (input.lowScore) refusal = 'weak';
    else refusal = outcomeFromClaim(input.claim);
    if (refusal === 'confirmed-new' || refusal === 'repeat') refusal = 'refused';
  }
  return resolveOutcome({ refusal, success: input.allow && input.wasHeld ? 'repeat' : null });
}

/** Module-level so a remount (back, refresh of the route, resume) keeps the memory of a confirm. */
export const confirmFlight = createSingleFlight();

export function confirmKey(userId: string | null, scanId: string | null | undefined, herbId: string): string {
  return `${userId ?? 'anon'}:${scanId ?? 'noscan'}:${herbId}`;
}
