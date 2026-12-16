// @vitest-environment jsdom
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null;
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_WELCOME_LOCATION', 'on');
  window.localStorage.clear();
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  vi.unstubAllEnvs();
});
async function mount() {
  const { UseMyLocation } = await import('./UseMyLocation');
  const el = document.createElement('div');
  document.body.appendChild(el);
  root = createRoot(el);
  await act(async () => root!.render(<UseMyLocation />));
  return el;
}
const geo = (impl: (ok: (p: unknown) => void, bad: (e: { code: number }) => void) => void) =>
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: impl }, configurable: true });

describe('Use my location', () => {
  it('asks nothing until tapped, then saves the state and the rounded point', async () => {
    const ask = vi.fn((ok: (p: unknown) => void) => ok({ coords: { latitude: 46.87, longitude: -113.99 } }));
    geo(ask);
    const el = await mount();
    expect(ask).not.toHaveBeenCalled();
    await act(async () => { el.querySelector('button')!.click(); });
    await vi.waitFor(() => expect(window.localStorage.getItem('plantdex.home-area.v1:device')).toContain('"state":"MT"'));
    expect(window.localStorage.getItem('plantdex.region-select.v1:device')).toContain('"state":"MT"');
    expect(window.localStorage.getItem('plantdex.home-area.v1:device')).toContain('"lat":46.9');
  });
  it('a refusal says why and saves nothing', async () => {
    geo((_ok, bad) => bad({ code: 1 }));
    const el = await mount();
    await act(async () => { el.querySelector('button')!.click(); });
    await vi.waitFor(() => expect(el.querySelector('[data-use-my-location-why]')?.textContent).toContain('Location is off for Plantdex'));
    expect(window.localStorage.getItem('plantdex.home-area.v1:device')).toBeNull();
  });
  it('renders nothing with the location flag off, and sits in both "choose your state" blocks', async () => {
    vi.stubEnv('NEXT_PUBLIC_WELCOME_LOCATION', '');
    const el = await mount();
    expect(el.querySelector('[data-use-my-location]')).toBeNull();
    for (const f of ['src/components/regional/LookForThese.tsx', 'src/components/regional/NoteworthyPlants.tsx']) {
      expect(readFileSync(f, 'utf8')).toContain('<UseMyLocation');
    }
  });
});

describe('the card grids are not drawn from the 112px chip', () => {
  it('Noteworthy Plants and the expansion grid use the 400px thumbnail (a chip is for strips under ~37px)', () => {
    for (const f of ['src/components/regional/NoteworthyPlants.tsx', 'src/components/expansion/ExpansionSection.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain('herb.thumb');
      expect(src).not.toContain('chipArt(');
    }
  });
});
