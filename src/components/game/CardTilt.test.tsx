// @vitest-environment jsdom
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const tick = vi.fn();
vi.mock('@/lib/haptics', () => ({ haptic: (...args: unknown[]) => tick(...args) }));

import { CardTilt } from './CardTilt';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let el: HTMLElement;
beforeEach(() => {
  tick.mockClear();
  window.localStorage.clear();
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  (window as unknown as { DeviceOrientationEvent: unknown }).DeviceOrientationEvent = class {};
  el = document.createElement('div');
  document.body.appendChild(el);
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  el.remove();
});

function orient(beta: number, gamma: number) {
  const event = new Event('deviceorientation') as Event & { beta: number; gamma: number };
  event.beta = beta;
  event.gamma = gamma;
  window.dispatchEvent(event);
}

describe('CardTilt', () => {
  it('leans with the phone and ticks on a foil tier', async () => {
    root = createRoot(el);
    await act(async () => root!.render(<CardTilt rarity="Rare"><div className="flip-scene" id="card" /></CardTilt>));
    expect(el.querySelector('[data-tilt-edge], [data-tilt-enable]')).toBeNull(); // no frame and no button
    await act(async () => orient(40, 0)); // neutral pose
    expect(tick).not.toHaveBeenCalled();
    for (let g = 0; g <= 30; g += 3) await act(async () => orient(40, g));
    const host = el.querySelector<HTMLElement>('.flip-scene')!;
    expect(host.style.transform).toMatch(/rotateY\(/);
    expect(Number(host.style.getPropertyValue('--edge-l'))).toBeGreaterThan(0); // gamma + swings the left side toward the viewer
    expect(host.style.getPropertyValue('--edge-r')).toBe('0.000');
    expect(host.querySelector('[data-holo-edge]')).not.toBeNull();
    expect(Number(host.style.getPropertyValue('--tilt-x'))).toBeGreaterThan(0);
  });

  it('a Common card leans with no ticks', async () => {
    root = createRoot(el);
    await act(async () => root!.render(<CardTilt rarity="Common"><div className="flip-scene" /></CardTilt>));
    await act(async () => orient(40, 0));
    await act(async () => orient(40, 25));
    expect(tick).not.toHaveBeenCalled();
    expect(el.querySelector<HTMLElement>('.flip-scene')!.style.transform).toMatch(/rotateY/);
    expect(el.querySelector('[data-holo-edge]')).toBeNull();
  });

  it('does nothing at all under reduced motion', async () => {
    window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
    root = createRoot(el);
    await act(async () => root!.render(<CardTilt rarity="Epic"><div className="flip-scene" /></CardTilt>));
    await act(async () => orient(40, 0));
    await act(async () => orient(40, 25));
    expect(el.querySelector<HTMLElement>('.flip-scene')!.style.transform).toBe('');
    expect(tick).not.toHaveBeenCalled();
  });

  it('asks first on iOS: no sensor is read until the player taps the card and approves', async () => {
    (window as unknown as { DeviceOrientationEvent: unknown }).DeviceOrientationEvent = Object.assign(class {}, { requestPermission: async () => 'granted' });
    root = createRoot(el);
    await act(async () => root!.render(<CardTilt rarity="Rare"><div className="flip-scene" /></CardTilt>));
    await act(async () => orient(40, 0));
    await act(async () => orient(40, 25));
    expect(el.querySelector<HTMLElement>('.flip-scene')!.style.transform).toBe('');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(el.textContent).not.toMatch(/tilt the card/i);
    await act(async () => {
      el.querySelector<HTMLElement>('.flip-scene')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await act(async () => orient(40, 0));
    await act(async () => orient(40, 25));
    expect(el.querySelector<HTMLElement>('.flip-scene')!.style.transform).toMatch(/rotateY/);
    expect(window.localStorage.getItem('plantdex.card-tilt.v1')).toBe('on');
  });
});
