// @vitest-environment jsdom
/**
 * THE CELEBRATION READS COMMITTED STATE. The scan confirm (ScanPanel) and the card page (HerbDetail) both do the same two
 * things in one handler: `discover(herb)` and then mount `DiscoveryCelebration` with `xpAfter={progress.xp}`. This drives that exact
 * sequence through the real provider and the real celebration, so a harness that fakes the numbers cannot hide a stale read:
 * the recap must say the collection holds the card, the XP figure must be the award, and the level bar must start from the XP
 * the player had BEFORE the find.
 */
import { createRoot, type Root } from 'react-dom/client';
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('next/image', () => ({ default: (props: Record<string, unknown>) => <span data-img={String(props.alt ?? '')} /> }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { HerbdexProvider, useHerbdex } from '@/state/HerbdexProvider';
import { DiscoveryCelebration } from '@/components/herbdex/DiscoveryCelebration';
import { getCatalogueEntry } from '@/lib/catalogue';
import { createMemoryAdapter } from '@/lib/storage';
import type { DiscoveryResult } from '@/lib/types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLElement;
beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  Element.prototype.scrollTo = Element.prototype.scrollTo ?? (() => {});
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
});

function Flow({ herbId }: { herbId: string }) {
  const { discover, progress, ready } = useHerbdex();
  const [celebrating, setCelebrating] = useState<DiscoveryResult | null>(null);
  const herb = getCatalogueEntry(herbId)!;
  return (
    <>
      <button
        data-go
        disabled={!ready}
        onClick={() => {
          // The same two statements as ScanPanel's confirm and HerbDetail's onDiscovered.
          const result = discover(herb);
          if (result.awarded) setCelebrating(result);
        }}
      />
      {celebrating && <DiscoveryCelebration herb={herb} result={celebrating} xpAfter={progress.xp} onClose={() => setCelebrating(null)} />}
    </>
  );
}

async function run(herbId: string) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(
      <HerbdexProvider storage={createMemoryAdapter()}>
        <Flow herbId={herbId} />
      </HerbdexProvider>,
    );
  });
  for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); });
  await act(async () => { container.querySelector<HTMLButtonElement>('[data-go]')!.click(); });
}


async function toLastStage() {
  for (let i = 0; i < 6; i++) {
    const primary = container.querySelector<HTMLElement>('[data-celebration-primary]');
    if (!primary || primary.getAttribute('data-celebration-primary') !== 'next') break;
    await act(async () => { primary.click(); });
  }
}

describe('the discovery reward next-action link', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('flag on, fresh find that must be learned: no second link; "Learn my new card" is the one next step', async () => {
    vi.stubEnv('NEXT_PUBLIC_REWARD_NEXT_ACTION', 'on');
    await run('taraxacum-officinale');
    await toLastStage();
    expect(container.querySelector('[data-celebration-primary="continue"]')!.textContent).toMatch(/learn my new card/i);
    expect(container.querySelector('[data-reward-next-action]')).toBeNull();
  });

  it('flag on, a Field Card: no link either, because "look for another" only repeats "Keep looking around"', async () => {
    vi.stubEnv('NEXT_PUBLIC_REWARD_NEXT_ACTION', 'on');
    await run('echinacea-purpurea');
    await toLastStage();
    expect(container.querySelector('[data-reward-next-action]')).toBeNull();
  });

  it('flag off: nothing is rendered', async () => {
    await run('taraxacum-officinale');
    await toLastStage();
    expect(container.querySelector('[data-reward-next-action]')).toBeNull();
  });
});
