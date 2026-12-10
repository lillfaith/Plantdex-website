/**
 * Native camera bridge for the iOS wrapper spike. TEST ONLY, flag-gated, inert on the web.
 *
 * - Gated twice: `NEXT_PUBLIC_NATIVE_WRAPPER === 'on'` (a build-time literal, so the bundler drops the
 *   dynamic imports below from the GitHub Pages export) AND `NEXT_PUBLIC_CAMERA_CAPTURE === 'on'` (the
 *   existing capture flag). Neither set: nothing here runs and no Capacitor code is in the bundle.
 * - It takes ONE photograph from the system camera (never the library) and hands it to `prepareImage`,
 *   so the output is a fresh JPEG with EXIF and GPS dropped, same as the web path. No original bytes.
 * - It adds no progression. The frame carries the same `source: 'live-camera'` tag the web capture does;
 *   whether a find is eligible is still decided by the server's capture session and receipt, never here.
 * - No location is read and `saveToGallery` is false: nothing is written to the player's library.
 * - Every plugin call is injected, so the whole decision table is unit-tested without a device.
 */
import { IDENTIFY_PROFILE, prepareImage, type PreparedImage, type PrepareProfile } from '../image-prepare';
import { isCameraCaptureEnabled, type CaptureChannel } from '../scan-capture';
import type { CapturedFrame } from '../scan-capture-camera';

export type NativePermission = 'granted' | 'denied' | 'prompt';

export type NativeCaptureResult =
  | { kind: 'photo'; frame: CapturedFrame }
  | { kind: 'cancelled' }
  | { kind: 'denied' }
  | { kind: 'unavailable' }
  | { kind: 'failed'; detail?: string };

/** The native error as text, with its plugin code when Capacitor gives one. Diagnostic builds print it. */
export function nativeErrorDetail(stage: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const code = (error as { code?: unknown } | null)?.code;
  return `${stage}: ${message}${typeof code === 'string' && code ? ` [${code}]` : ''}`;
}

/** Diagnostic builds only (`NEXT_PUBLIC_NATIVE_DEBUG=on`): show the hidden native error under the message. */
export const NATIVE_DEBUG_ON = process.env.NEXT_PUBLIC_NATIVE_DEBUG === 'on';

export interface NativeCameraDeps {
  isNative(): boolean;
  checkPermission(): Promise<NativePermission>;
  requestPermission(): Promise<NativePermission>;
  /** One system-camera photograph as a readable URL. Throws on cancel or refusal. */
  takePhoto(): Promise<{ url: string }>;
  /** One photograph chosen from the photo library (CameraSource.Photos). Throws on cancel or refusal. Identify-only. */
  pickLibraryPhoto?(): Promise<{ url: string }>;
  fetchBlob(url: string): Promise<Blob>;
  prepare(file: File, profile: PrepareProfile): Promise<PreparedImage>;
}

export function isNativeWrapperBuild(): boolean {
  return process.env.NEXT_PUBLIC_NATIVE_WRAPPER === 'on';
}

/** True only in a wrapper build that also has live capture switched on. */
export function nativeCaptureEnabled(): boolean {
  return isNativeWrapperBuild() && isCameraCaptureEnabled();
}

function isCancel(error: unknown): boolean {
  return /cancel/i.test(error instanceof Error ? error.message : String(error));
}
function isDenied(error: unknown): boolean {
  return /denied|permission/i.test(error instanceof Error ? error.message : String(error));
}

export async function captureWithNativeCamera(
  deps: NativeCameraDeps,
  channel: CaptureChannel = 'collect',
  profile: PrepareProfile = IDENTIFY_PROFILE,
): Promise<NativeCaptureResult> {
  if (!nativeCaptureEnabled() || !deps.isNative()) return { kind: 'unavailable' };
  let stage = 'permission';
  try {
    let permission = await deps.checkPermission();
    if (permission === 'prompt') permission = await deps.requestPermission();
    if (permission !== 'granted') return { kind: 'denied' };

    let photo: { url: string };
    try {
      photo = await deps.takePhoto();
    } catch (error) {
      if (isCancel(error)) return { kind: 'cancelled' };
      if (isDenied(error)) return { kind: 'denied' };
      return { kind: 'failed', detail: nativeErrorDetail('getPhoto', error) };
    }
    stage = 'read photo file';
    const blob = await deps.fetchBlob(photo.url);
    stage = 'prepare image';
    const image = await deps.prepare(new File([blob], 'native-capture.jpg', { type: blob.type || 'image/jpeg' }), profile);
    return { kind: 'photo', frame: { image, channel, source: 'live-camera' } };
  } catch (error) {
    return { kind: 'failed', detail: nativeErrorDetail(stage, error) };
  }
}

export type NativeLibraryResult =
  | { kind: 'photo'; image: PreparedImage }
  | { kind: 'cancelled' }
  | { kind: 'denied' }
  | { kind: 'unavailable' }
  | { kind: 'failed'; detail?: string };

/**
 * ONE LIBRARY PHOTO, IDENTIFY-ONLY. It returns the prepared image and NOTHING that says "live camera":
 * the caller tags it `import`, which `channelForPhotos` reads as a lookup, so a set holding it can never collect.
 * It never touches the camera permission and never prompts: the source is fixed to Photos.
 */
export async function pickLibraryWithNativePicker(
  deps: NativeCameraDeps,
  profile: PrepareProfile = IDENTIFY_PROFILE,
): Promise<NativeLibraryResult> {
  if (!nativeCaptureEnabled() || !deps.isNative() || !deps.pickLibraryPhoto) return { kind: 'unavailable' };
  let stage = 'getPhoto (library)';
  try {
    let photo: { url: string };
    try {
      photo = await deps.pickLibraryPhoto();
    } catch (error) {
      if (isCancel(error)) return { kind: 'cancelled' };
      if (isDenied(error)) return { kind: 'denied' };
      return { kind: 'failed', detail: nativeErrorDetail(stage, error) };
    }
    stage = 'read photo file';
    const blob = await deps.fetchBlob(photo.url);
    stage = 'prepare image';
    const image = await deps.prepare(new File([blob], 'native-library.jpg', { type: blob.type || 'image/jpeg' }), profile);
    return { kind: 'photo', image };
  } catch (error) {
    return { kind: 'failed', detail: nativeErrorDetail(stage, error) };
  }
}

/**
 * The real Capacitor bindings, resolved lazily. The `if` is a build-time literal: with the flag off the
 * whole body, and both package imports, are removed from the static export.
 */
export async function loadNativeCameraDeps(): Promise<NativeCameraDeps | null> {
  if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on') return null;
  const [{ Capacitor }, { Camera, CameraResultType, CameraSource }] = await Promise.all([
    import('@capacitor/core'),
    import('@capacitor/camera'),
  ]);
  const normalise = (state: string): NativePermission =>
    state === 'granted' ? 'granted' : state === 'denied' ? 'denied' : 'prompt';
  return {
    isNative: () => Capacitor.isNativePlatform(),
    checkPermission: async () => normalise((await Camera.checkPermissions()).camera),
    requestPermission: async () => normalise((await Camera.requestPermissions({ permissions: ['camera'] })).camera),
    takePhoto: async () => {
      const photo = await Camera.getPhoto({
        source: CameraSource.Camera,
        resultType: CameraResultType.Uri,
        quality: 90,
        allowEditing: false,
        correctOrientation: true,
        saveToGallery: false,
      });
      if (!photo.webPath) throw new Error('no photo');
      return { url: photo.webPath };
    },
    pickLibraryPhoto: async () => {
      const photo = await Camera.getPhoto({
        source: CameraSource.Photos, // never Prompt: the two actions are two buttons
        resultType: CameraResultType.Uri,
        quality: 90,
        allowEditing: false,
        correctOrientation: true,
      });
      if (!photo.webPath) throw new Error('no photo');
      return { url: photo.webPath };
    },
    fetchBlob: async (url) => (await fetch(url)).blob(),
    prepare: prepareImage,
  };
}
