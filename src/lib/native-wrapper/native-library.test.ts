import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadNativeCameraDeps, pickLibraryWithNativePicker, type NativeCameraDeps } from './native-camera';
import { channelForPhotos, collectAllowed } from '../scan-flow';
import { modeFor, rulesFor } from '../scan-stage';
import { readFileSync } from 'node:fs';

const on = () => {
  vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'on');
  vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on');
};
afterEach(() => vi.unstubAllEnvs());
const deps = (over: Partial<NativeCameraDeps> = {}): NativeCameraDeps => ({
  isNative: () => true,
  checkPermission: async () => 'granted',
  requestPermission: async () => 'granted',
  takePhoto: async () => ({ url: 'x' }),
  pickLibraryPhoto: async () => ({ url: 'lib' }),
  fetchBlob: async () => new Blob(['raw'], { type: 'image/heic' }),
  prepare: async () => ({ blob: new Blob(['jpeg']), contentType: 'image/jpeg', extension: 'jpg' }),
  ...over,
});

describe('V12 direct camera and separate library action', () => {
  it('the library action returns a prepared image and never asks for camera permission', async () => {
    on();
    const check = vi.fn(async () => 'granted' as const);
    const r = await pickLibraryWithNativePicker(deps({ checkPermission: check }));
    expect(r.kind).toBe('photo');
    expect(check).not.toHaveBeenCalled();
  });
  it('cancel and refusal are clean results; flags off is unavailable', async () => {
    on();
    expect((await pickLibraryWithNativePicker(deps({ pickLibraryPhoto: async () => { throw new Error('User cancelled photos app'); } }))).kind).toBe('cancelled');
    expect((await pickLibraryWithNativePicker(deps({ pickLibraryPhoto: async () => { throw new Error('permission denied'); } }))).kind).toBe('denied');
    vi.unstubAllEnvs();
    expect((await pickLibraryWithNativePicker(deps())).kind).toBe('unavailable');
  });
  it('a set mixing library and camera photos can never collect', () => {
    on();
    const mixed = [{ source: 'camera' as const }, { source: 'import' as const }];
    expect(channelForPhotos(mixed)).toBe('lookup');
    expect(collectAllowed(channelForPhotos(mixed))).toBe(false);
    expect(modeFor(true, mixed)).toBe('library');
    expect(rulesFor(modeFor(true, mixed)).canCollect).toBe(false);
    expect(collectAllowed(channelForPhotos([{ source: 'camera' }, { source: 'camera' }]))).toBe(true);
  });
  it('the bindings use Camera for take-photo and Photos for the library, never Prompt', async () => {
    const src = readFileSync('src/lib/native-wrapper/native-camera.ts', 'utf8');
    expect(src).toContain('CameraSource.Camera');
    expect(src).toContain('CameraSource.Photos');
    expect(src).not.toContain('CameraSource.Prompt');
    expect(await loadNativeCameraDeps()).toBeNull();
  });
  it('the capture panel opens the native camera on mount and closes on cancel', () => {
    const src = readFileSync('src/components/scan/CameraCapturePanel.tsx', 'utf8');
    expect(src).toMatch(/autoOpened/);
    expect(src).toMatch(/kind === 'cancelled'\) \{[^}]*onCancel\(\)/);
  });
});
