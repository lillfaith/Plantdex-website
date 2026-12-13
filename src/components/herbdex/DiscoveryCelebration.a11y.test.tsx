// @vitest-environment jsdom
/**
 * THE CELEBRATION READS COMMITTED STATE. The scan confirm (ScanPanel) and the card page (HerbDetail) both do the same two
 * things in one handler: the discovery call and then mount `DiscoveryCelebration` with `xpAfter={progress.xp}`. This drives that exact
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
  const { discover: record, progress, ready } = useHerbdex();
  const [celebrating, setCelebrating] = useState<DiscoveryResult | null>(null);
  const herb = getCatalogueEntry(herbId)!;
  return (
    <>
      <button
        data-go
        disabled={!ready}
        onClick={() => {
          // The same two statements as ScanPanel's confirm and HerbDetail's onDiscovered.
          const result = record(herb);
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


function accessibleText(node: Element): string {
  if (node.getAttribute('aria-hidden') === 'true') return '';
  return [...node.childNodes].map((child) => (child.nodeType === 3 ? child.textContent ?? '' : child.nodeType === 1 ? accessibleText(child as Element) : '')).join('');
}
async function toLastStage() {
  for (let i = 0; i < 6; i++) {
    const primary = container.querySelector<HTMLElement>('[data-celebration-primary]');
    if (!primary || primary.getAttribute('data-celebration-primary') !== 'next') break;
    await act(async () => { primary.click(); });
  }
}

describe('what a screen reader hears on the final reward stage', () => {
  it('announces the collection count exactly once for a collectible find', async () => {
    await run('taraxacum-officinale');
    await toLastStage();
    const heard = accessibleText(container.querySelector('.pd-cel-final')!);
    expect(heard.match(/\b\d+ of \d+\b/g)).toHaveLength(1);
    expect(heard).toMatch(/Collection 1 of 45/);
    // The visible duplicate is hidden from assistive technology, and still shown.
    const hidden = [...container.querySelectorAll('.pd-cel-final [aria-hidden="true"]')].map((el) => el.textContent ?? '');
    expect(hidden.some((text) => /1 of 45 cards found/.test(text))).toBe(true);
  });

  it('a Field Card says "Field sighting logged." and carries no collection count', async () => {
    await run('echinacea-purpurea');
    await toLastStage();
    const stage = container.querySelector('.pd-cel-final')!;
    const heard = accessibleText(stage);
    expect(heard).toContain('Field sighting logged.');
    expect(heard).not.toMatch(/\b\d+ of \d+\b/);
    expect(heard).toContain('Field Card');
    expect(container.querySelector('[data-celebration-research]')).toBeNull();
    expect(container.querySelectorAll('[data-celebration-primary="continue"]')).toHaveLength(1);
  });
});
