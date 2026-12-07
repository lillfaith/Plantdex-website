/**
 * THE SCAN, ONE STAGE AT A TIME. Pure: no DOM, no network, no store.
 *
 * capture -> review -> (consent) -> identifying -> results -> confirm
 *
 * Every stage has exactly ONE primary action, and `controlsFor(stage)` is the closed list of what
 * the screen may show then. The point of the list is the test beside it: a control that is not on
 * the current stage's list cannot be added to that stage without the build noticing.
 *
 * NOTHING HERE IS A RULE; it only reads them. The photo floor and ceiling come from `scans.ts`
 * (the same constants the request builder and the function's validation use), and the camera /
 * library split from `scan-flow.ts`. The wording is generated from those numbers, so the screen
 * cannot say "two required, three recommended" while the button enforces something else.
 */
import { channelForPhotos, type PhotoSource } from './scan-flow';
import { MAX_OBSERVATION_PHOTOS, minPhotosFor } from './scans';

// ---- mode ------------------------------------------------------------------------------------

/**
 * camera   - in-app camera photos (or nothing held yet while the camera pilot is on): can collect.
 * library  - at least one library photo: identification only, whatever else is held.
 * standard - the camera pilot is off: identification only, nothing can be proved camera-taken.
 */
export type CaptureMode = 'camera' | 'library' | 'standard';

export function modeFor(cameraOn: boolean, photos: readonly { source?: PhotoSource }[]): CaptureMode {
  if (!cameraOn) return 'standard';
  if (photos.length === 0) return 'camera';
  return photos.every((photo) => photo.source === 'camera') ? 'camera' : 'library';
}

export interface CaptureRules {
  readonly min: number;
  readonly max: number;
  /** May this mode ever unlock a NEW card? */
  readonly canCollect: boolean;
}

export function rulesFor(mode: CaptureMode): CaptureRules {
  // Delegated, not restated: `channelForPhotos` is what the request builder classifies with.
  const channel = mode === 'camera' ? 'collect' : mode === 'library' ? 'lookup' : 'unspecified';
  return { min: minPhotosFor(channel), max: MAX_OBSERVATION_PHOTOS, canCollect: mode === 'camera' };
}

/** Which slot indexes are required: derived from the floor, never declared per slot. */
export const slotRequired = (mode: CaptureMode, index: number): boolean => index < rulesFor(mode).min;

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const IDENTIFY_ONLY_LABEL = 'Identify only';

/** The one sentence above the slots. Numbers are interpolated from `rulesFor`. */
export function captureInstruction(mode: CaptureMode): string {
  const { min, max } = rulesFor(mode);
  switch (mode) {
    case 'camera':
      return `Take ${min} ${plural(min, 'photo', 'photos')} with the in-app camera. Extra angles are optional, up to ${max} of the same plant.`;
    case 'library':
      return `Add ${min} to ${max} photos of the same plant. A library photo can suggest what it is but cannot collect a card.`;
    case 'standard':
      return `Take ${min} to ${max} photos of the same plant, the same individual rather than two of the same kind.`;
  }
}

/** The footer counter. */
export function captureCounter(mode: CaptureMode, held: number): string {
  const { min, max } = rulesFor(mode);
  const head = `${held} of ${max} added`;
  if (held >= min) return `${head} · ready to identify`;
  const need = min - held;
  return `${head} · ${need} more ${mode === 'camera' ? 'camera ' : ''}${plural(need, 'photo', 'photos')} needed`;
}

/** True when a held library photo makes this identification-only. The ONE place that says so. */
export const isIdentifyOnly = (mode: CaptureMode): boolean => mode === 'library';

// ---- stage -----------------------------------------------------------------------------------

export const STAGES = ['capture', 'review', 'consent', 'identifying', 'results', 'confirm'] as const;
export type ScanStage = (typeof STAGES)[number];

export interface StageInput {
  readonly photoCount: number;
  readonly minimum: number;
  /** Consent is enforced and not yet given. */
  readonly consentNeeded: boolean;
  /** The player pressed Continue on the review stage. */
  readonly consentRequested: boolean;
  readonly busy: boolean;
  readonly hasResult: boolean;
  readonly confirmed: boolean;
}

export function stageFor(input: StageInput): ScanStage {
  if (input.confirmed) return 'confirm';
  if (input.hasResult) return 'results';
  if (input.busy) return 'identifying';
  if (input.photoCount < input.minimum) return 'capture';
  if (input.consentNeeded && input.consentRequested) return 'consent';
  return 'review';
}

export type StageControl =
  | 'take-photo' | 'library' | 'remove' | 'replace' | 'add-angle'
  | 'continue' | 'identify'
  | 'send' | 'not-now' | 'back' | 'privacy-link'
  | 'confirm-match' | 'none-match' | 'another-angle' | 'compare' | 'open-card' | 'retry';

/** The primary action, and the closed list of every other control that may be on screen. */
export function controlsFor(stage: ScanStage, ctx: { consentNeeded?: boolean } = {}): { primary: StageControl | null; secondary: readonly StageControl[] } {
  switch (stage) {
    case 'capture':
      return { primary: 'take-photo', secondary: ['library', 'remove', 'replace'] };
    case 'review':
      return { primary: ctx.consentNeeded ? 'continue' : 'identify', secondary: ['add-angle', 'remove', 'replace'] };
    case 'consent':
      return { primary: 'send', secondary: ['not-now', 'back', 'privacy-link'] };
    case 'identifying':
      return { primary: null, secondary: [] };
    case 'results':
      return { primary: 'confirm-match', secondary: ['compare', 'none-match', 'another-angle', 'retry'] };
    case 'confirm':
      return { primary: 'open-card', secondary: ['another-angle'] };
  }
}

// ---- the consent gate (the only path to the network) ------------------------------------------

/**
 * Wraps the identify call so a photo byte cannot leave before consent. `allowed` is
 * `mayTransmit(...)` evaluated at call time, never a value cached from earlier.
 */
export function createIdentifyGate<A extends unknown[], R>(deps: {
  allowed: () => boolean;
  identify: (...args: A) => Promise<R>;
}) {
  return {
    async run(...args: A): Promise<{ sent: false } | { sent: true; result: R }> {
      if (!deps.allowed()) return { sent: false };
      return { sent: true, result: await deps.identify(...args) };
    },
  };
}

export { channelForPhotos };
