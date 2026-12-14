// @vitest-environment jsdom
/**
 * THE HERBALISM TAB'S LAYOUT CONTRACTS (owner request, 2026-12): the profile opens on Herbalism, the
 * Preparations heading keeps its icon beside the word, the Guide link and its "?" sit together, a part's
 * word is never split, and Taste and Aromatic profile are one matched, centred, two-line pair.
 *
 * jsdom has no layout engine, so this pins the STRUCTURE and the rules that produce the layout; the
 * rendered widths at 320, 390 and 430px were measured in a real browser (see the lane report).
 */
import { readFileSync } from 'node:fs';
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { PartsAndPreparations, TasteAromaSection } from './CardBackDetails';
import { PRINTED_CARDS } from '@/lib/deck';
import { defaultTabFor, PROFILE_TABS } from '@/lib/profile-sections';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const read = (path: string) => readFileSync(path, 'utf8');
let root: Root | null = null;
let container: HTMLElement | null = null;

function mount(node: React.ReactNode): HTMLElement {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root!.render(node));
  return container;
}
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

const herb = (id: string) => PRINTED_CARDS.find((h) => h.id === id)!;

describe('which tab the profile opens on', () => {
  it('opens Herbalism for anyone who can read the card, Field Identification while it is locked', () => {
    expect(defaultTabFor('discovered')).toBe('herbal-knowledge');
    expect(defaultTabFor('readable')).toBe('herbal-knowledge');
    expect(defaultTabFor('locked')).toBe('field-identification');
  });

  it('only ever returns a real tab, and the bar keeps its order (Field Identification first)', () => {
    const ids = PROFILE_TABS.map((t) => t.id) as string[];
    for (const access of ['locked', 'readable', 'discovered'] as const) {
      expect(ids).toContain(defaultTabFor(access));
    }
    expect(ids[0]).toBe('field-identification');
  });

  it('is the initial state of ProfileTabs, and a hash still overrides it afterwards', () => {
    const tabs = read('src/components/herbdex/ProfileTabs.tsx');
    expect(tabs).toContain('useState<ProfileTabId>(defaultTabFor(access))');
    expect(tabs).not.toContain("useState<ProfileTabId>('field-identification')");
    // The hash effect runs on mount, after the initial state, so a deep link wins.
    expect(tabs).toMatch(/fromHash\(\);\s*window\.addEventListener\('hashchange'/);
  });
});

describe('Preparations and Usable Parts', () => {
  const dandelion = herb('taraxacum-officinale');

  it('uses the compact heading (icon beside the word, one line) for both panels of the pair', () => {
    const el = mount(<PartsAndPreparations herb={dandelion} />);
    const headings = [...el.querySelectorAll('h2.panel-pill')];
    expect(headings.map((h) => h.textContent)).toEqual(['Usable Parts', 'Preparations']);
    for (const h of headings) {
      expect(h.className).toContain('panel-pill--compact');
      expect(h.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    }
    const css = read('src/components/herbdex/herbal-compact.css');
    expect(css).toMatch(/\.panel-pill--compact[\s\S]*?white-space:\s*nowrap/);
    expect(css).toMatch(/\.panel-pill--compact[\s\S]*?display:\s*flex/);
  });

  it('pairs the panels side by side only while both fit, and wraps rather than squeezing', () => {
    const el = mount(<PartsAndPreparations herb={dandelion} />);
    expect(el.querySelector('[data-testid="parts-preps-pair"]')?.className).toBe('herbal-pair');
    const css = read('src/components/herbdex/herbal-compact.css');
    expect(css).toMatch(/\.herbal-pair\s*\{[^}]*flex-wrap:\s*wrap/);
  });

  it('puts the "?" directly beside the Guide link, on one row, and not beside the word', () => {
    const el = mount(<PartsAndPreparations herb={herb('hypericum-perforatum')} />);
    const rows = [...el.querySelectorAll('[data-testid="prep-guide-row"]')];
    expect(rows.length).toBeGreaterThan(0);
    const both = rows.filter((row) => row.querySelector(':scope > a') && row.querySelector(':scope > button'));
    expect(both.length, 'Infusion has both a guide and a definition').toBeGreaterThan(0);
    for (const row of both) {
      // The definition's <dialog> is the button's own sibling and is not drawn until opened.
      const kids = [...row.children].map((c) => c.tagName);
      expect(kids).toEqual(['A', 'BUTTON', 'DIALOG']);
    }
    // The word itself carries no "?" any more.
    for (const word of el.querySelectorAll('.herbal-tile-grid--preps .herbal-tile-word')) {
      expect(word.querySelector('button')).toBeNull();
    }
  });

  it('keeps every guide link a real link to its preparation guide', () => {
    const el = mount(<PartsAndPreparations herb={dandelion} />);
    const hrefs = [...el.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/learn/preparations#infusion');
  });

  it('never splits a word: tile words opt out of the reading skin\'s anywhere-wrapping', () => {
    const css = read('src/components/herbdex/herbal-compact.css');
    expect(css).toMatch(/\.herbal-tile-word\s*\{[^}]*overflow-wrap:\s*normal/);
    const el = mount(<PartsAndPreparations herb={dandelion} />);
    const flower = [...el.querySelectorAll('.herbal-tile-word')].find((w) => w.textContent === 'Flower');
    expect(flower).toBeTruthy();
  });
});

describe('Aromatic and Taste profile', () => {
  it('renders as one matched, centred, two-line pair for every printed card', () => {
    for (const card of PRINTED_CARDS) {
      const el = mount(<TasteAromaSection herb={card} />);
      const strips = [...el.querySelectorAll('.herbal-strip')];
      expect(strips.length, card.id).toBe(2);
      const shapes = strips.map((strip) => {
        expect(strip.className, card.id).toContain('items-center');
        expect(strip.className, card.id).toContain('text-center');
        expect(strip.className, card.id).toContain('flex-col');
        // Exactly two children: the label line, then the values line.
        expect([...strip.children].map((c) => c.tagName)).toEqual(['SPAN', 'UL']);
        expect(strip.querySelector('ul')?.className, card.id).toContain('justify-center');
        return strip.className;
      });
      expect(new Set(shapes).size, `${card.id}: both strips share one class list`).toBe(1);
      act(() => root!.unmount());
      container!.remove();
      root = null;
      container = null;
    }
  });

  it('labels stay the deck\'s own words', () => {
    const el = mount(<TasteAromaSection herb={herb('taraxacum-officinale')} />);
    const labels = [...el.querySelectorAll('.herbal-strip > span')].map((s) => s.textContent);
    expect(labels).toEqual(['Taste Profile', 'Aromatic Profile']);
  });
});
