// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FirstScanAgreement } from '../scan/FirstScanAgreement';
import { CoinCountUp } from './CoinCountUp';
import { shouldClaim, shouldClaimRepeat } from '@/lib/scan-receipt';
import { channelForPhotos } from '@/lib/scan-flow';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

/**
 * MOCKED-BROWSER journey (jsdom, real components, no network): capture -> agreement -> result -> coin count-up.
 * The camera and the identifier are not exercised here (they are covered by scan-flow / scan-edge tests and the
 * REAL-TEST-BACKEND probes); this walks the screens a player sees around them.
 */
describe('scan journey, mocked browser', () => {
  it('in-app camera photos are a collect observation; a flagged set is lookup and claims nothing', () => {
    vi.stubEnv('NEXT_PUBLIC_CAMERA_CAPTURE', 'on');
    const ok = [{ source: 'camera' as const }, { source: 'camera' as const }];
    expect(channelForPhotos(ok)).toBe('collect');
    const flagged = [{ source: 'camera' as const, suspect: true }, { source: 'camera' as const, suspect: true }];
    expect(channelForPhotos(flagged)).toBe('lookup');
    const base = { signedIn: true, receipt: { id: 'r' } as never, score: 0.9 };
    expect(shouldClaim({ ...base, channel: 'lookup', wasHeld: false })).toBe(false);
    expect(shouldClaimRepeat({ ...base, channel: 'lookup', wasHeld: true })).toBe(false);
    expect(shouldClaim({ ...base, channel: 'collect', wasHeld: false })).toBe(true);
  });

  it('the agreement gates the first photo: accept needs the checkbox, then fires once', () => {
    const onAccept = vi.fn();
    act(() => root.render(<FirstScanAgreement onAccept={onAccept} onDecline={() => undefined} declined={false} />));
    const accept = host.querySelector<HTMLButtonElement>('[data-agreement-primary]')!;
    expect(accept.disabled).toBe(true);
    act(() => host.querySelector<HTMLInputElement>('[data-agreement-checkbox]')!.click());
    expect(accept.disabled).toBe(false);
    act(() => accept.click());
    expect(onAccept).toHaveBeenCalledTimes(1);
  });

  it('the celebration shows the coin count-up and lands on the awarded amount', () => {
    vi.useFakeTimers();
    let t = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: (n: number) => void) => setTimeout(() => cb((t += 100)), 100) as unknown as number);
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    act(() => root.render(<CoinCountUp amount={50} />));
    expect(host.querySelector('[data-testid="coin-countup"]')).not.toBeNull();
    act(() => void vi.advanceTimersByTime(2000));
    expect(host.textContent).toContain('+50 coins');
    expect(host.textContent).toContain('Card of the Day');
    vi.unstubAllGlobals();
  });

  it('reduced motion shows the final number at once', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    act(() => root.render(<CoinCountUp amount={50} />));
    expect(host.textContent).toContain('+50 coins');
    vi.unstubAllGlobals();
  });
});

describe('Card of the Day fun fact row', () => {
  it('is in the existing panel, external and discreet, and follows the featured plant', () => {
    const src = readFileSync('src/components/coins/CardOfTheDay.tsx', 'utf8');
    expect(src).toContain('funFactFor(herb.id)');
    expect(src).toMatch(/target="_blank"[\s\S]*noopener/);
    expect(src.match(/<section/g)).toHaveLength(1); // no second panel
    // A quieter, shorter panel: thumbnail, name, status, ONE action and one fact (the fact is last).
    expect(src).toContain('data-testid="cotd-status"');
    expect(src).toContain('View {herb.commonName}'); // discovered: open the card
    expect(src).toContain('Open the scanner'); // undiscovered: the existing scan action
    expect(src.indexOf('Open the scanner')).toBeLessThan(src.indexOf('A little botanical secret'));
    expect(src).toContain('fact.emoji');
    expect(src).toContain('w-[3.5rem]');
    expect(src).toMatch(/before:-inset-y-2\.5/);
    expect(src).toContain('text-[0.72rem]');
    // No box of its own: the note carries no background, ring or padding classes beyond a hairline rule.
    const noteStart = src.indexOf('data-testid="cotd-fact"');
    expect(src.slice(noteStart, noteStart + 100)).not.toMatch(/\b(bg-|ring-|px-)/);
  });
});
