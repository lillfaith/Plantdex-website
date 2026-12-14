import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  captureWithNativeCamera,
  isNativeWrapperBuild,
  loadNativeCameraDeps,
  nativeCaptureEnabled,
  type NativeCameraDeps,
  type NativePermission,
} from './native-camera';

const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

function deps(over: Partial<NativeCameraDeps> & { permission?: NativePermission; asked?: NativePermission } = {}) {
  const calls: string[] = [];
  const d: NativeCameraDeps = {
    isNative: () => true,
    checkPermission: async () => {
      calls.push('check');
      return over.permission ?? 'granted';
    },
    requestPermission: async () => {
      calls.push('request');
      return over.asked ?? 'granted';
    },
    takePhoto: async () => {
      calls.push('take');
      return { url: 'capacitor://localhost/_capacitor_file_/x.jpg' };
    },
    fetchBlob: async () => new Blob(['raw-camera-bytes'], { type: 'image/heic' }),
    prepare: async () => ({ blob: new Blob(['jpeg']), contentType: 'image/jpeg', extension: 'jpg' }),
    ...over,
  };
  return { d, calls };
}

afterEach(() => vi.unstubAllEnvs());
const on = () => {
  vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'on');
  vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on');
};

describe('native camera bridge decision table', () => {
  it('is off unless BOTH flags are on, and then touches nothing', async () => {
    const { d, calls } = deps();
    expect(isNativeWrapperBuild()).toBe(false);
    expect((await captureWithNativeCamera(d)).kind).toBe('unavailable');
    vi.stubEnv('NEXT_PUBLIC_NATIVE_WRAPPER', 'on');
    expect((await captureWithNativeCamera(d)).kind).toBe('unavailable'); // capture flag still off
    expect(nativeCaptureEnabled()).toBe(false);
    expect(calls).toEqual([]);
    vi.unstubAllEnvs();
    expect(await loadNativeCameraDeps()).toBeNull(); // flag off: the body is never reached
  });

  it('is unavailable on the web even with both flags on', async () => {
    on();
    const { d, calls } = deps({ isNative: () => false });
    expect((await captureWithNativeCamera(d)).kind).toBe('unavailable');
    expect(calls).toEqual([]);
  });

  it('returns a re-encoded JPEG tagged live-camera, never the original bytes', async () => {
    on();
    const prepare = vi.fn(async () => ({ blob: new Blob(['jpeg']), contentType: 'image/jpeg' as const, extension: 'jpg' as const }));
    const { d } = deps({ prepare });
    const r = await captureWithNativeCamera(d, 'collect');
    expect(r.kind).toBe('photo');
    if (r.kind !== 'photo') return;
    expect(r.frame).toMatchObject({ channel: 'collect', source: 'live-camera' });
    expect(r.frame.image.contentType).toBe('image/jpeg');
    expect(prepare).toHaveBeenCalledTimes(1);
  });

  it('asks once when permission is undecided, and never opens the camera when refused', async () => {
    on();
    const a = deps({ permission: 'prompt', asked: 'denied' });
    expect((await captureWithNativeCamera(a.d)).kind).toBe('denied');
    expect(a.calls).toEqual(['check', 'request']);
    const b = deps({ permission: 'denied' });
    expect((await captureWithNativeCamera(b.d)).kind).toBe('denied');
    expect(b.calls).toEqual(['check']); // no prompt, no camera
  });

  it('maps cancel, denial and failure without throwing', async () => {
    on();
    const run = (err: Error) => captureWithNativeCamera(deps({ takePhoto: async () => { throw err; } }).d);
    expect((await run(new Error('User cancelled photos app'))).kind).toBe('cancelled');
    expect((await run(new Error('User denied access to camera'))).kind).toBe('denied');
    expect((await run(new Error('boom'))).kind).toBe('failed');
    const bad = deps({ prepare: async () => { throw new Error('unprocessable'); } });
    expect((await captureWithNativeCamera(bad.d)).kind).toBe('failed');
  });
});

describe('the wrapper stays out of the static export', () => {
  it('the config defaults the flag to the literal off', () => {
    expect(strip(readFileSync('next.config.ts', 'utf8'))).toMatch(
      /NEXT_PUBLIC_NATIVE_WRAPPER:\s*process\.env\.NEXT_PUBLIC_NATIVE_WRAPPER \?\? 'off'/,
    );
  });

  it('only src/lib/native-wrapper mentions Capacitor, and its imports sit behind the flag literal', () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name).replace(/\\/g, '/');
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) && !path.startsWith('src/lib/native-wrapper/')) {
          if (/@capacitor\//.test(strip(readFileSync(path, 'utf8')))) offenders.push(path);
        }
      }
    };
    walk('src');
    expect(offenders).toEqual([]);
    const src = strip(readFileSync('src/lib/native-wrapper/native-camera.ts', 'utf8'));
    const guard = src.indexOf("process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on'");
    expect(guard).toBeGreaterThan(-1);
    for (const m of src.matchAll(/import\('@capacitor\/[a-z-]+'\)/g)) expect(m.index!).toBeGreaterThan(guard);
    expect(src).not.toMatch(/^import .* from '@capacitor/m); // no static import
    expect(src).not.toMatch(/saveToGallery:\s*true|Geolocation|CameraSource\.Prompt/);
  });

  it('ships exactly one location permission string (when-in-use, for the welcome) and no remote server URL', () => {
    const plist = readFileSync('ios/App/App/Info.plist', 'utf8');
    // The welcome's one-shot coarse state guess is the ONLY location use. Anything broader stays forbidden.
    expect([...plist.matchAll(/<key>([^<]*Location[^<]*)<\/key>/g)].map((m) => m[1])).toEqual(['NSLocationWhenInUseUsageDescription']);
    expect(plist).not.toMatch(/NSLocationAlways|NSLocationAlwaysAndWhenInUse|UIBackgroundModes|NSLocationTemporary/);
    expect(plist).toMatch(/NSCameraUsageDescription/);
    expect(plist).toMatch(/NSPhotoLibraryUsageDescription/);
    expect(strip(readFileSync('capacitor.config.ts', 'utf8'))).not.toMatch(/server\s*:/);
  });

  /** Meaningful after a flag-off `next build`; skips when there is no out/ (verify tests before it builds). */
  const required = process.env.REQUIRE_NATIVE_BUNDLE === '1';
  it.skipIf(!required && !existsSync('out/_next'))('a flag-off export contains no Capacitor or bridge code', () => {
    expect(process.env.NEXT_PUBLIC_NATIVE_WRAPPER ?? 'off').toBe('off');
    let scanned = 0;
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(js|html|txt)$/.test(name)) {
          scanned += 1;
          const text = readFileSync(path, 'utf8');
          if (/@capacitor|CapacitorCamera|isNativePlatform|captureWithNativeCamera|native-capture\.jpg/.test(text)) found.push(path);
        }
      }
    };
    walk('out');
    expect(scanned).toBeGreaterThan(50);
    expect(found).toEqual([]);
  });
});

describe('V1.1 scan copy and haptics', () => {
  it('no shipped scan copy carries a test label', async () => {
    const { captureChannelNote } = await import('../scan-flow');
    for (const signedIn of [true, false]) {
      for (const channel of ['collect', 'lookup', 'unspecified'] as const) {
        expect(captureChannelNote({ channel, photoCount: 0, signedIn }) ?? '').not.toMatch(/\(test\)|preview/i);
      }
    }
  });
  it('haptic is a no-op without a native shell, for every kind', async () => {
    const { haptic } = await import('../haptics');
    for (const kind of ['tap', 'success', 'capture', 'match'] as const) expect(haptic(kind, {})).toBe('none');
    expect(haptic('capture', { nativeImpact: () => undefined })).toBe('native');
    expect(haptic('capture', { nativeImpact: () => undefined, reducedMotion: true })).toBe('none');
  });
  it('a native camera failure never falls back to the web preview', async () => {
    const { captureStateCopy } = await import('../scan-capture-copy');
    expect(captureStateCopy('error', { native: true }).message).toMatch(/could not take a photo/);
  });
});
