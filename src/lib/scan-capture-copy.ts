/**
 * Words for each capture state. Functional wording, labelled for owner review (D7).
 *
 * RULES THE TEST PINS: no state's copy says or implies that a capture shows where a plant was or
 * that anybody found it; `denied` says the choice is changed in browser settings (this code never
 * asks twice); every non-working state points at the fail-safe (library photo = identification
 * only), never at a route to a card.
 */
import type { CaptureState } from './scan-capture';

export interface CaptureStateCopy {
  message: string;
  /** Whether a "open / try again" button makes sense in this state. */
  canOpen: boolean;
  /** The label for that button. */
  openLabel: string;
  /** Short numbered recovery steps, when the fix is outside the page. */
  steps?: readonly string[];
}

/** iPhone/iPad Safari (any iOS browser is WebKit). Used only to choose which recovery steps to print. */
export function isAppleWebKit(userAgent: string | undefined): boolean {
  return !!userAgent && /iPhone|iPad|iPod/.test(userAgent);
}

export const SAFARI_CAMERA_STEPS = [
  'Tap the aA button in the address bar, then Website Settings.',
  'Set Camera to Ask or Allow.',
  'Or open Settings > Safari > Camera and choose Ask or Allow.',
  'Come back to this page and tap Try again.',
] as const;

export const GENERIC_CAMERA_STEPS = [
  'Open your browser’s site settings for this page (usually the lock or tune icon in the address bar).',
  'Set Camera to Allow.',
  'Come back to this page and tap Try again.',
] as const;

const LIBRARY = 'You can still identify from a library photo.';

export function captureStateCopy(
  state: CaptureState,
  options: { native?: boolean; safari?: boolean } = {},
): CaptureStateCopy {
  if (options.native && state === 'denied') {
    return {
      message: `Camera access is off for Plantdex. Turn it on in Settings > Plantdex > Camera, then come back. ${LIBRARY}`,
      canOpen: false,
      openLabel: 'Try again',
    };
  }
  if (options.native && state === 'error') {
    return {
      message: `The camera could not take a photo. Try again. ${LIBRARY}`,
      canOpen: true,
      openLabel: 'Try again',
    };
  }
  switch (state) {
    case 'not-asked':
      return {
        message:
          'Plantdex will ask your browser for camera access. The camera stays on this page only, nothing is saved by opening it, and no location is read.',
        canOpen: true,
        openLabel: 'Open camera',
      };
    case 'prompting':
      return { message: 'Waiting for your browser’s camera permission prompt…', canOpen: false, openLabel: 'Open camera' };
    case 'granted':
      return { message: 'Camera ready. Frame one plant and take the photo.', canOpen: false, openLabel: 'Open camera' };
    case 'capturing':
      return { message: 'Taking the photo…', canOpen: false, openLabel: 'Open camera' };
    case 'captured':
      return {
        message: 'Photo added. Open the camera again for another angle, or identify now.',
        canOpen: true,
        openLabel: 'Open camera',
      };
    case 'denied':
      return {
        message: `Camera access is blocked for this page. Allow it, then try again. ${LIBRARY}`,
        canOpen: true,
        openLabel: 'Try again',
        steps: options.safari ? SAFARI_CAMERA_STEPS : GENERIC_CAMERA_STEPS,
      };
    case 'no-device':
      return { message: `No camera was found on this device. ${LIBRARY}`, canOpen: true, openLabel: 'Try again' };
    case 'in-use':
      return {
        message: `The camera is busy in another app or tab. Close it, then try again. ${LIBRARY}`,
        canOpen: true,
        openLabel: 'Try again',
      };
    case 'overconstrained':
      return {
        message: `This camera could not start with the requested settings. Try again, or switch camera in your browser. ${LIBRARY}`,
        canOpen: true,
        openLabel: 'Try again',
      };
    case 'insecure-context':
      return { message: `The camera only works on a secure (https) page. ${LIBRARY}`, canOpen: false, openLabel: 'Try again' };
    case 'unsupported':
      return { message: `This browser cannot open a camera from a page. ${LIBRARY}`, canOpen: false, openLabel: 'Try again' };
    case 'error':
      return { message: `The camera could not be started. Try again, or reload the page. ${LIBRARY}`, canOpen: true, openLabel: 'Try again' };
  }
}

/**
 * Why a camera photo cannot collect right now, said truthfully. This used to be one sentence
 * ("The camera session could not be started") for every cause, including a dropped connection
 * and an expired session, so "try the camera again" was advice that could not work.
 * Every variant ends at what the player can actually do, and none implies a route to a card
 * that bypasses the camera: a second photo only LOOKS the plant up.
 */
export type CaptureUnavailable =
  | 'signed_out'
  | 'too_many_open_sessions'
  | 'daily_session_limit'
  | 'network'
  | 'not-deployed'
  | 'not_signed_in'
  | 'expired';

export function captureUnavailableMessage(why: CaptureUnavailable): string {
  switch (why) {
    case 'signed_out':
    case 'not_signed_in':
      return 'Sign in to collect a plant from a camera photo. Signed out, a photo can only look a plant up: add another photo of the same plant, or sign in and try again.';
    case 'too_many_open_sessions':
      return 'You have several unfinished camera sessions. They expire within ten minutes; wait a little and try again to collect. Meanwhile you can add another photo of the same plant to look it up.';
    case 'daily_session_limit':
      return 'You have reached today’s limit of camera collections. Add another photo of the same plant to look it up, or try the camera again tomorrow.';
    case 'network':
      return 'Plantdex could not reach the server to prepare the camera. Check your connection, then open the camera and take the photo again to collect, or add another photo of the same plant to look it up.';
    case 'not-deployed':
      return 'Collecting from the camera is not available here yet. Add another photo of the same plant to look it up.';
    case 'expired':
    default:
      return 'This camera capture has timed out. Open the camera and take the photo again to collect, or add another photo of the same plant to look it up.';
  }
}
