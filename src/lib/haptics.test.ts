import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { detectChannel, haptic } from './haptics';

describe('haptics: native only, light impact, no-op on the web', () => {
  it('is nothing in a bare environment (web)', () => {
    expect(detectChannel({})).toBe('none');
    expect(haptic('success', {})).toBe('none');
  });
  it('fires one light impact on a native shell, for either kind', () => {
    const impact = vi.fn();
    expect(haptic('tap', { nativeImpact: impact })).toBe('native');
    expect(haptic('success', { nativeImpact: impact })).toBe('native');
    expect(impact).toHaveBeenCalledTimes(2);
  });
  it('is silent under reduced motion, whatever the device offers', () => {
    const impact = vi.fn();
    expect(haptic('success', { nativeImpact: impact, reducedMotion: true })).toBe('none');
    expect(impact).not.toHaveBeenCalled();
  });
  it('never uses the Vibration API', () => {
    const src = readFileSync('src/lib/haptics.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/vibrate/i);
  });
  it('swallows a throwing or rejecting impact', async () => {
    expect(haptic('tap', { nativeImpact: () => { throw new Error('x'); } })).toBe('none');
    expect(haptic('tap', { nativeImpact: () => Promise.reject(new Error('x')) })).toBe('native');
    await Promise.resolve();
  });
  it('the native binding exposes light impact only, behind the build-time flag', () => {
    const src = readFileSync('src/lib/native-wrapper/native-haptics.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src.indexOf("NEXT_PUBLIC_NATIVE_WRAPPER !== 'on'")).toBeGreaterThan(-1);
    expect(src.indexOf("NEXT_PUBLIC_NATIVE_WRAPPER")).toBeLessThan(src.indexOf("import('@capacitor/haptics')"));
    expect(src).toContain('ImpactStyle.Light');
    expect(src).not.toMatch(/notification|ImpactStyle\.(Medium|Heavy)|vibrate/);
  });
  it('is called only from earned moments, never from an error path', () => {
    for (const f of ['src/components/ui/EarnedMomentHost.tsx', 'src/components/herbdex/DiscoveryCelebration.tsx']) {
      expect(readFileSync(f, 'utf8')).toContain("from '@/lib/haptics'");
    }
    for (const f of ['src/components/scan/ScanPanel.tsx', 'src/components/scan/CameraCapturePanel.tsx']) {
      // V1.1: the scan screens may fire only the two earned scan moments, never on a refusal.
      const calls = [...readFileSync(f, 'utf8').matchAll(/haptic\('(\w+)'\)/g)].map((m) => m[1]);
      for (const kind of calls) expect(['capture', 'match']).toContain(kind);
    }
  });
});
