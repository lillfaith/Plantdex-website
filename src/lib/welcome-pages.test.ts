import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPrintedCard } from './deck';
import { nextSlide, WELCOME_SLIDE_MS, WELCOME_SLIDESHOW_CARDS } from './welcome-pages';

const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const HOME = readFileSync('src/app/page.tsx', 'utf8');
const CARDS = strip(readFileSync('src/components/start/WelcomeCards.tsx', 'utf8'));
const INTRO = strip(readFileSync('src/components/start/WelcomeIntro.tsx', 'utf8'));

describe('the welcome slideshow', () => {
  it('turns through the same five cards the Home page deals', () => {
    const block = HOME.match(/const SHOWCASE_CARDS = \[([\s\S]*?)\] as const/)![1]!;
    const ids = [...block.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
    expect([...WELCOME_SLIDESHOW_CARDS]).toEqual(ids);
  });

  it('uses real printed cards only', () => {
    for (const id of WELCOME_SLIDESHOW_CARDS) expect(getPrintedCard(id), id).toBeTruthy();
  });

  it('wraps and never runs on an empty list', () => {
    expect(nextSlide(0, 5)).toBe(1);
    expect(nextSlide(4, 5)).toBe(0);
    expect(nextSlide(3, 0)).toBe(0);
    expect(WELCOME_SLIDE_MS).toBeGreaterThanOrEqual(2000);
  });

  it('respects reduced motion, a hidden tab, and does not loop forever', () => {
    expect(CARDS).toContain('prefers-reduced-motion: reduce');
    expect(CARDS).toContain('document.hidden');
    expect(CARDS).toContain("addEventListener('visibilitychange'");
    expect(CARDS).toContain('const ROUNDS = 3');
    expect(CARDS).toContain('motion-reduce:transition-none');
    // A moving page must be stoppable.
    expect(CARDS).toMatch(/\{running \? 'Pause' : 'Play'\}/);
  });
});

describe('a first-time player gets the whole welcome', () => {
  it('shows every scene on first open, not only after "Take the tour"', () => {
    expect(INTRO).not.toMatch(/FirstWelcome/);
    expect(INTRO).not.toMatch(/!requested \?/);
    expect(INTRO).toMatch(/<Scene\b/);
    expect(INTRO).toContain('shouldShowWelcome');
  });

  it('keeps every route out writing the seen flag, and the guided-tour offer on the last page', () => {
    expect(INTRO).toContain('welcomeLanding(exit).markSeen');
    expect(INTRO).toContain('startWalkthrough()');
    expect(readFileSync('src/components/start/WelcomeScenes.tsx', 'utf8')).toContain('Show me around');
  });

  it('keeps the page controls at 44px or more', () => {
    // Skip and Back carry the 44px hit-area utility; Next is a 48px key.
    expect(INTRO.match(/tap-44/g)?.length).toBeGreaterThanOrEqual(2);
    expect(INTRO).toMatch(/min-h-12[^"]*[^"]*welcome-key/);
  });
});
