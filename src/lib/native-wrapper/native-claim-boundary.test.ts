import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { channelForPhotos, collectAllowed } from '../scan-flow';
import { shouldClaim } from '../scan-receipt';

const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const receipt = { id: 'r1' } as never;

afterEach(() => vi.unstubAllEnvs());

describe('a library photo can identify but never reaches claim', () => {
  it('library-only or mixed photo sets are a lookup, even in a native build', () => {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'on');
    vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on');
    for (const photos of [[{ source: 'import' as const }], [{ source: 'camera' as const }, { source: 'import' as const }], [{}], []]) {
      const channel = channelForPhotos(photos);
      expect(channel).toBe('lookup');
      expect(collectAllowed(channel)).toBe(false);
      expect(shouldClaim({ channel, signedIn: true, wasHeld: false, receipt, score: 0.99 })).toBe(false);
    }
  });
  it('only an all-camera set collects (native frames carry the camera tag)', () => {
    vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on');
    expect(channelForPhotos([{ source: 'camera' }])).toBe('collect');
  });
  it('the panel only ever hands a native frame to onCaptured, and never opens the library from native code', () => {
    const panel = strip(readFileSync('src/components/scan/CameraCapturePanel.tsx', 'utf8'));
    const native = panel.slice(panel.indexOf('const openNative'), panel.indexOf('const open = '));
    expect(native).toContain('captureWithNativeCamera(deps, \'collect\')');
    expect(native).toContain('onCaptured(');
    expect(native).not.toMatch(/onUseLibrary|'import'|claimDiscovery|discover\(/);
  });
  it('the bridge selects the library only in its identify-only picker, never Prompt, and never claims or discovers', () => {
    const bridge = strip(readFileSync('src/lib/native-wrapper/native-camera.ts', 'utf8'));
    expect(bridge).toContain('CameraSource.Camera');
    expect(bridge).not.toMatch(/CameraSource\.Prompt|pickImages|claimDiscovery|discover\(/);
    // Photos appears exactly once, inside pickLibraryPhoto, which has no camera-permission call and returns no `live-camera` frame.
    expect(bridge.match(/CameraSource\.Photos/g)).toHaveLength(1);
    const picker = bridge.slice(bridge.indexOf('export async function pickLibraryWithNativePicker'), bridge.indexOf('export async function loadNativeCameraDeps'));
    expect(picker).not.toMatch(/live-camera|checkPermission|requestPermission/);
  });
  it('the library picker in ObservationPhotos tags every library file import, native or not', () => {
    const src = strip(readFileSync('src/components/scan/ObservationPhotos.tsx', 'utf8'));
    expect(src).toContain("source: 'camera' | 'import' = 'import'");
    expect(src).not.toMatch(/captureWithNativeCamera|live-camera/);
    expect(src).toMatch(/pickLibraryWithNativePicker/);
    expect(src).toMatch(/\), 'import'\);/);
  });
});
