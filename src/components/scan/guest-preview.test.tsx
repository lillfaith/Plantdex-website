// @vitest-environment jsdom
/** The guest card preview changes NOTHING: no discovery, XP, coins or mastery, and it is offered once per device. */
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('next/image', () => ({ default: (props: Record<string, unknown>) => <span data-img={String(props.alt ?? '')} /> }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { HerbdexProvider, useHerbdex } from '@/state/HerbdexProvider';
import { DiscoveryCelebration } from '@/components/herbdex/DiscoveryCelebration';
import { getCatalogueEntry } from '@/lib/catalogue';
import { createMemoryAdapter } from '@/lib/storage';
import { guestPreviewPlan, GUEST_PREVIEW_KEY, SAMPLE_CARD_ID, guestPreviewUsed, markGuestPreviewUsed } from '@/lib/guest-preview';
import type { ScanCandidate } from '@/lib/plant-match';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
beforeEach(() => {
  window.localStorage.clear();
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  Element.prototype.scrollTo = Element.prototype.scrollTo ?? (() => {});
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
});

const cand = (herbId: string | undefined, confirmable: boolean, score = 0.8, name = 'Some plant'): ScanCandidate =>
  ({ scientificName: name, commonName: name, score, match: { kind: confirmable ? 'exact' : 'none', eligibility: 'exact', herbId, confirmable } }) as unknown as ScanCandidate;

describe('guest preview plan', () => {
  it('uses the suggested plant’s own card when it exists', () => {
    const plan = guestPreviewPlan([cand('taraxacum-officinale', true)], 'plantnet');
    expect(plan.kind).toBe('card');
    if (plan.kind === 'card') expect(plan.cta).toBe('Reveal card');
  });
  it('offers the Wild Violet sample when there is no card', () => {
    const plan = guestPreviewPlan([cand(undefined, false)], 'plantnet');
    expect(plan).toMatchObject({ kind: 'sample', herbId: SAMPLE_CARD_ID, cta: 'Reveal a sample card' });
    expect(getCatalogueEntry(SAMPLE_CARD_ID)?.commonName).toBe('Wild Violet');
  });
  it('offers another angle for an unclear photo or no candidates', () => {
    expect(guestPreviewPlan([cand('taraxacum-officinale', true, 0.02)], 'plantnet').kind).toBe('retry');
    expect(guestPreviewPlan([], 'plantnet')).toMatchObject({ kind: 'retry', cta: 'Try another angle' });
  });
  it('is once per device', () => {
    expect(guestPreviewUsed()).toBe(false);
    markGuestPreviewUsed();
    expect(window.localStorage.getItem(GUEST_PREVIEW_KEY)).toBe('used');
    expect(guestPreviewUsed()).toBe(true);
  });
  it('imports no store, reducer or progression module', () => {
    const src = readFileSync('src/lib/guest-preview.ts', 'utf8');
    const imports = src.split('\n').filter((l) => l.startsWith('import')).join('\n');
    expect(imports).not.toMatch(/herbdex-reducer|progression|storage|HerbdexProvider/);
  });
});

describe('preview reveal', () => {
  it('shows the card and the sign-in line, and records nothing', async () => {
    let seen: ReturnType<typeof useHerbdex> | null = null;
    function Probe() {
      seen = useHerbdex();
      const herb = getCatalogueEntry('viola-sororia')!;
      return (
        <DiscoveryCelebration
          herb={herb}
          result={{ awarded: false, xpAwarded: 0, newAchievementIds: [] }}
          xpAfter={0}
          onClose={() => {}}
          preview={{ startHref: '/account?returnTo=%2Fscan', startLabel: 'Start my collection', exploreLabel: 'Keep exploring', line: 'Sign in to collect cards on your next finds.' }}
        />
      );
    }
    const container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root!.render(<HerbdexProvider storage={createMemoryAdapter()}><Probe /></HerbdexProvider>));
    const before = JSON.stringify(seen!.state);
    // Reduced motion lands on the card step; advance to the end.
    for (let i = 0; i < 2; i++) {
      const next = container.querySelector<HTMLElement>('[data-celebration-primary="next"]');
      if (next) await act(async () => next.click());
    }
    const text = container.textContent ?? '';
    expect(text).toContain('Card preview');
    expect(text).toContain('Wild Violet');
    expect(text).toContain('Sign in to collect cards on your next finds.');
    expect(text).toContain('Start my collection');
    expect(text).toContain('Keep exploring');
    expect(text).not.toMatch(/XP|Level \d|Garden/);
    expect(JSON.stringify(seen!.state)).toBe(before);
    expect(seen!.progress.xp).toBe(0);
  });
});
