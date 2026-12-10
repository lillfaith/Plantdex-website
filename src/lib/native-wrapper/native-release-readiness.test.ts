import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/*
 * NATIVE iOS FAILURES THAT NO BROWSER TEST CAN SEE.
 *
 * 1.0.0 (3) failed every camera capture on a physical iPhone: Camera 8's `getPhoto` refuses to run
 * unless Info.plist carries ALL of the keys in its `CameraPropertyListKeys`, including
 * NSPhotoLibraryAddUsageDescription, and rejects before presenting the camera. The message is not a
 * cancel or a denial, so the app showed its generic "could not take a photo". These tests read the
 * plugin's OWN Swift source, so a plugin upgrade that adds a key fails here, not on a phone.
 */

const root = process.cwd();
const plist = readFileSync(join(root, 'ios/App/App/Info.plist'), 'utf8');

describe('Info.plist satisfies the camera plugin', () => {
  const swift = readFileSync(
    join(root, 'node_modules/@capacitor/camera/ios/Sources/CameraPlugin/CameraTypes.swift'),
    'utf8',
  );
  const block = swift.slice(swift.indexOf('enum CameraPropertyListKeys'));
  const required = [...block.slice(0, block.indexOf('var link')).matchAll(/= "(NS\w+)"/g)].map((m) => m[1]!);

  it('reads the required keys from the plugin itself', () => {
    expect(required).toEqual(
      expect.arrayContaining(['NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSPhotoLibraryAddUsageDescription']),
    );
  });

  it('declares every key getPhoto checks, each with a non-empty string', () => {
    for (const key of required) {
      expect(plist, `${key} missing: getPhoto rejects before the camera opens`).toMatch(
        new RegExp(`<key>${key}</key>\\s*<string>[^<]{10,}</string>`),
      );
    }
  });

  it('never saves to the library, so the add-to-library text says so', () => {
    expect(plist).toMatch(/<key>NSPhotoLibraryAddUsageDescription<\/key>\s*<string>Plantdex never saves photos to your photo library\.<\/string>/);
    expect(readFileSync(join(root, 'src/lib/native-wrapper/native-camera.ts'), 'utf8')).toContain('saveToGallery: false');
  });
});

describe('a native camera failure keeps its real cause', () => {
  afterEach(() => vi.unstubAllEnvs());

  async function load() {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'on');
    vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on');
    vi.resetModules();
    return import('./native-camera');
  }

  const deps = (over: Record<string, unknown>) => ({
    isNative: () => true,
    checkPermission: async () => 'granted' as const,
    requestPermission: async () => 'granted' as const,
    takePhoto: async () => ({ url: 'capacitor://localhost/_capacitor_file_/x.jpg' }),
    pickLibraryPhoto: async () => ({ url: 'capacitor://localhost/_capacitor_file_/y.jpg' }),
    fetchBlob: async () => new Blob(['x'], { type: 'image/jpeg' }),
    prepare: async () => ({ blob: new Blob(['x']), contentType: 'image/jpeg', extension: 'jpg', width: 1, height: 1 }) as never,
    ...over,
  });

  it('reports the missing-plist rejection as failed, with the plugin message and stage', async () => {
    const { captureWithNativeCamera } = await load();
    const error = Object.assign(new Error('You are missing NSPhotoLibraryAddUsageDescription in your Info.plist file.'), {
      code: 'UNIMPLEMENTED',
    });
    const result = await captureWithNativeCamera(deps({ takePhoto: async () => Promise.reject(error) }) as never);
    expect(result.kind).toBe('failed');
    expect(result.kind === 'failed' && result.detail).toBe(
      'getPhoto: You are missing NSPhotoLibraryAddUsageDescription in your Info.plist file. [UNIMPLEMENTED]',
    );
  });

  it('names the stage when the file read or image preparation fails', async () => {
    const { captureWithNativeCamera } = await load();
    const read = await captureWithNativeCamera(deps({ fetchBlob: async () => Promise.reject(new TypeError('Load failed')) }) as never);
    expect(read.kind === 'failed' && read.detail).toBe('read photo file: Load failed');
    const prep = await captureWithNativeCamera(deps({ prepare: async () => Promise.reject(new Error('decode')) }) as never);
    expect(prep.kind === 'failed' && prep.detail).toBe('prepare image: decode');
  });

  it('still separates cancel and denial from failure', async () => {
    const { captureWithNativeCamera } = await load();
    expect((await captureWithNativeCamera(deps({ takePhoto: async () => Promise.reject(new Error('User cancelled photos app')) }) as never)).kind).toBe('cancelled');
    expect((await captureWithNativeCamera(deps({ takePhoto: async () => Promise.reject(new Error('User denied access to camera')) }) as never)).kind).toBe('denied');
  });

  it('keeps the camera capture a live-camera frame and the library pick an image only', async () => {
    const { captureWithNativeCamera, pickLibraryWithNativePicker } = await load();
    const shot = await captureWithNativeCamera(deps({}) as never);
    expect(shot.kind === 'photo' && shot.frame.source).toBe('live-camera');
    const picked = await pickLibraryWithNativePicker(deps({}) as never);
    expect(picked.kind).toBe('photo');
    expect(picked).not.toHaveProperty('frame');
  });

  it('shows the hidden detail only in a diagnostic build', () => {
    const panel = readFileSync(join(root, 'src/components/scan/CameraCapturePanel.tsx'), 'utf8');
    expect(panel).toMatch(/\{NATIVE_DEBUG_ON && nativeDetail && state === 'error' &&/);
    expect(readFileSync(join(root, 'src/lib/native-wrapper/native-camera.ts'), 'utf8')).toContain(
      "process.env.NEXT_PUBLIC_NATIVE_DEBUG === 'on'",
    );
  });
});

describe('account emails from the iOS app open somewhere that works', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('points native email links at the website, and leaves the web build on its own origin', async () => {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'on');
    vi.resetModules();
    const native = await import('../auth-redirect');
    expect(native.emailLinkOrigin('capacitor://localhost')).toBe('https://plantdex.online');
    expect(native.passwordResetRedirectUrl(native.emailLinkOrigin('capacitor://localhost'))).toBe(
      'https://plantdex.online/account/reset/',
    );
    vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'off');
    vi.resetModules();
    const web = await import('../auth-redirect');
    expect(web.emailLinkOrigin('https://plantdex.online')).toBe('https://plantdex.online');
    expect(web.emailLinkOrigin('http://localhost:3000')).toBe('http://localhost:3000');
  });

  it('is what AuthProvider passes for both signup and reset', () => {
    const auth = readFileSync(join(root, 'src/state/AuthProvider.tsx'), 'utf8');
    expect(auth).toContain('signupConfirmRedirectUrl(emailLinkOrigin(window.location.origin)');
    expect(auth).toContain('passwordResetRedirectUrl(emailLinkOrigin(window.location.origin)');
  });
});
