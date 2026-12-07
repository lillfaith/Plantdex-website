// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CameraCapturePanel } from '@/components/scan/CameraCapturePanel';
import { captureStateCopy, isAppleWebKit, SAFARI_CAMERA_STEPS } from './scan-capture-copy';
import { CAPTURE_STATES, type CaptureState } from './scan-capture';
import { createCameraCapture, type CaptureDeps } from './scan-capture-camera';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const reject = (name: string) => Object.assign(new Error(name), { name });
const stream = () => ({ getTracks: () => [{ stop: vi.fn() }] });

function deps(over: Partial<CaptureDeps> & { perm?: () => 'granted' | 'prompt' | 'denied' | null } = {}): CaptureDeps {
  const { perm, ...rest } = over;
  const store: Record<string, string> = {};
  return {
    getUserMedia: vi.fn(async () => stream()),
    environment: { secureContext: true, hasGetUserMedia: true },
    storage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => void (store[k] = v), removeItem: (k) => void delete store[k] },
    createCanvas: () => ({ getContext: () => null, toBlob: (cb) => cb(null) }),
    prepare: vi.fn(),
    queryPermission: perm ? async () => perm() : undefined,
    ...rest,
  } as CaptureDeps;
}

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on'));
afterEach(() => vi.unstubAllEnvs());

describe('every camera failure has its own concise words and a way forward', () => {
  it.each([
    ['NotAllowedError', 'denied', /blocked/],
    ['NotFoundError', 'no-device', /No camera was found/],
    ['NotReadableError', 'in-use', /busy in another app/],
    ['OverconstrainedError', 'overconstrained', /requested settings/],
    ['AbortError', 'error', /could not be started/],
  ])('%s -> %s', async (name, want, words) => {
    const cam = createCameraCapture({ deps: () => deps({ getUserMedia: vi.fn(async () => { throw reject(name); }) }) });
    cam.probe();
    expect(await cam.request()).toBe(want);
    const copy = captureStateCopy(cam.state);
    expect(copy.message).toMatch(words);
    expect(copy.canOpen).toBe(true); // Try again is always on offer for a recoverable failure
    expect(copy.message).toMatch(/library photo/);
  });

  it('every state has copy, and no two recoverable failures share a sentence', () => {
    const messages = CAPTURE_STATES.map((s) => captureStateCopy(s as CaptureState).message);
    expect(new Set(messages).size).toBe(CAPTURE_STATES.length);
  });

  it('blocked state carries Safari steps (aA menu and Settings > Safari > Camera) on iOS, generic steps elsewhere', () => {
    const safari = captureStateCopy('denied', { safari: true });
    expect(safari.steps).toBe(SAFARI_CAMERA_STEPS);
    expect(safari.steps!.join(' ')).toMatch(/aA/);
    expect(safari.steps!.join(' ')).toMatch(/Settings > Safari > Camera/);
    expect(captureStateCopy('denied').steps!.join(' ')).not.toMatch(/Safari/);
    expect(isAppleWebKit('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(true);
    expect(isAppleWebKit('Mozilla/5.0 (X11; Linux x86_64) Chrome/120')).toBe(false);
  });
});

describe('Deny -> Allow recovery', () => {
  it('a stale block is cleared when the permission query now says granted or prompt, never re-blocked by the hint', async () => {
    let status: 'denied' | 'granted' = 'denied';
    const d = deps({ perm: () => status, getUserMedia: vi.fn(async () => { throw reject('NotAllowedError'); }) });
    const cam = createCameraCapture({ deps: () => d });
    cam.probe();
    expect(await cam.request()).toBe('denied');
    expect(await cam.refresh()).toBe('denied'); // still denied: stays denied
    status = 'granted'; // player allowed it in Settings and came back
    expect(await cam.refresh()).toBe('not-asked');
    expect(d.storage!.getItem('plantdex.camera-capture.v1:device')).not.toBe('{"declined":true}');
  });

  it('where the permission cannot be queried (Safari) nothing changes until the player taps Try again, which re-asks and succeeds', async () => {
    const gum = vi.fn().mockRejectedValueOnce(reject('NotAllowedError')).mockResolvedValue(stream());
    const cam = createCameraCapture({ deps: () => deps({ getUserMedia: gum, perm: () => null }) });
    cam.probe();
    expect(await cam.request()).toBe('denied');
    expect(await cam.refresh()).toBe('denied');
    expect(gum).toHaveBeenCalledTimes(1);
    expect(await cam.request()).toBe('granted');
    expect(gum).toHaveBeenCalledTimes(2);
  });

  it('the permission change event moves denied -> not-asked', async () => {
    let fire: (s: 'granted' | 'prompt' | 'denied') => void = () => {};
    const d = deps({ getUserMedia: vi.fn(async () => { throw reject('NotAllowedError'); }), watchPermission: (cb) => { fire = cb; return () => {}; } });
    const cam = createCameraCapture({ deps: () => d });
    cam.probe();
    await cam.request();
    const seen: string[] = [];
    cam.watch((s) => seen.push(s));
    fire('granted');
    expect(seen).toEqual(['not-asked']);
  });

  it('the panel: blocked -> player allows in Settings -> returns (visibilitychange) -> block is gone, Open camera offered', async () => {
    let status: 'prompt' | 'denied' | 'granted' = 'prompt';
    const gum = vi.fn(async () => { throw reject('NotAllowedError'); });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: gum } });
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: { query: async () => ({ state: status, addEventListener: () => {}, removeEventListener: () => {} }) },
    });
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<CameraCapturePanel slotLabel="Whole plant" scope={null} onCaptured={() => {}} onUseLibrary={() => {}} onCancel={() => {}} />));
    const click = async (label: RegExp) => {
      const b = [...host.querySelectorAll('button')].find((x) => label.test(x.textContent ?? ''))!;
      await act(async () => b.click());
    };
    await click(/Open camera/);
    status = 'denied';
    expect(host.textContent).toMatch(/blocked for this page/);
    expect(host.querySelector('[data-camera-recovery-steps]')).not.toBeNull();
    expect([...host.querySelectorAll('button')].some((b) => /Try again/.test(b.textContent ?? ''))).toBe(true);
    status = 'granted';
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); });
    expect(host.textContent).not.toMatch(/blocked for this page/);
    expect(host.textContent).toMatch(/Plantdex will ask your browser/);
    await act(async () => root.unmount());
    host.remove();
  });
});
