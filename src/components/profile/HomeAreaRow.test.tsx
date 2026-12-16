// @vitest-environment jsdom
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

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
  const { HomeAreaRow } = await import('./HomeAreaRow');
  const el = document.createElement('div');
  document.body.appendChild(el);
  root = createRoot(el);
  await act(async () => root!.render(<HomeAreaRow />));
  return el;
}

describe('the profile Location row lets location be set up after the welcome', () => {
  it('with no saved area it still shows "Not set" and a Set up button, and opening it offers the automatic key', async () => {
    const el = await mount();
    expect(el.textContent).toContain('Not set');
    const btn = el.querySelector<HTMLButtonElement>('[data-home-area-setup]')!;
    expect(btn.textContent).toContain('Set up');
    await act(async () => btn.click());
    expect(el.querySelector('[data-home-area-panel]')).not.toBeNull();
    expect(el.textContent).toContain('Set up automatically (recommended)');
    expect(el.textContent).not.toContain('Find plants near you'); // no welcome heading in the profile
  });
  it('asks the phone for nothing until that key is tapped', async () => {
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
    const el = await mount();
    await act(async () => el.querySelector<HTMLButtonElement>('[data-home-area-setup]')!.click());
    expect(getCurrentPosition).not.toHaveBeenCalled();
    const key = [...el.querySelectorAll('button')].find((b) => /Set up automatically/.test(b.textContent ?? ''))!;
    await act(async () => { key.click(); await Promise.resolve(); await Promise.resolve(); });
    await vi.waitFor(() => expect(getCurrentPosition).toHaveBeenCalledTimes(1));
  });
  it('with the flag off and no area it renders nothing, as before', async () => {
    vi.stubEnv('NEXT_PUBLIC_WELCOME_LOCATION', '');
    const el = await mount();
    expect(el.querySelector('[data-home-area]')).toBeNull();
  });
});
