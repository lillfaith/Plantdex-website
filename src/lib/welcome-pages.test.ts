import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPrintedCard } from './deck';
import herbsData from '../data/herbs.json';
import {
  nextSlide,
  slideTraits,
  WELCOME_SLIDE_MIN_MS,
  WELCOME_SLIDE_MS,
  WELCOME_SLIDESHOW_CARDS,
  WELCOME_TRAITS_LABEL,
  WELCOME_TRAITS_PER_CARD,
} from './welcome-pages';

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
    expect(WELCOME_SLIDE_MS).toBeGreaterThanOrEqual(WELCOME_SLIDE_MIN_MS);
  });

  it('respects reduced motion, a hidden tab, and does not loop forever', () => {
    expect(CARDS).toContain('prefers-reduced-motion: reduce');
    expect(CARDS).toContain('document.hidden');
    expect(CARDS).toContain("addEventListener('visibilitychange'");
    expect(CARDS).toContain('const ROUNDS = 1');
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
    // The last page's key IS "Show me around": it closes the intro and starts the guided tour by itself.
    expect(INTRO).toContain("{last ? 'Show me around' : 'Next'}");
  });

  it('keeps the page controls at 44px or more', () => {
    // Skip and Back carry the 44px hit-area utility; Next is a 48px key.
    expect(INTRO.match(/tap-44/g)?.length).toBeGreaterThanOrEqual(2);
    expect(INTRO).toMatch(/min-h-12[^"]*[^"]*welcome-key/);
  });
});

describe('the traits that pop up with each card', () => {
  const raw = (Array.isArray(herbsData) ? herbsData : (herbsData as { herbs: unknown[] }).herbs) as {
    id: string;
    back: { healingTraits: string[] };
  }[];

  it('every shown trait is, verbatim, one of that card\'s own printed Healing Traits', () => {
    for (const id of WELCOME_SLIDESHOW_CARDS) {
      const printed = raw.find((herb) => herb.id === id)!.back.healingTraits;
      const shown = slideTraits(getPrintedCard(id)!);
      expect(shown.length, id).toBeGreaterThan(0);
      for (const trait of shown) expect(printed, `${id}: ${trait}`).toContain(trait);
    }
  });

  it('shows at most three, and they are the first three as printed, in order', () => {
    expect(WELCOME_TRAITS_PER_CARD).toBe(3);
    for (const id of WELCOME_SLIDESHOW_CARDS) {
      const printed = raw.find((herb) => herb.id === id)!.back.healingTraits;
      expect(slideTraits(getPrintedCard(id)!)).toEqual(printed.slice(0, 3));
    }
    expect(slideTraits({ back: { healingTraits: [] } })).toEqual([]);
    expect(slideTraits({ back: { healingTraits: ['Only one'] } })).toEqual(['Only one']);
    expect(slideTraits({ back: { healingTraits: ['A', 'B', 'C', 'D'] } })).toEqual(['A', 'B', 'C']);
  });

  it('frames them as traditional use, never as a claim, and invents no wording of its own', () => {
    expect(WELCOME_TRAITS_LABEL).toBe('Traditional use');
    expect(CARDS).not.toContain('WELCOME_TRAITS_NOTE');
    expect(CARDS).toContain('WELCOME_TRAITS_LABEL');
    expect(CARDS).toContain('slideTraits(front)');
    // The component never types a trait, and never reads one from anywhere but the card in front.
    expect(CARDS).not.toMatch(/healingTraits/);
    expect(CARDS).not.toMatch(/treat|cure|heal(?!ing)|relieve/i);
  });

  it('sits in a FIXED-HEIGHT area, so 0, 1 or 2 traits never move the layout', () => {
    const area = CARDS.match(/<div data-welcome-traits className="([^"]*)"/)![1]!;
    expect(area).toMatch(/\bh-\[[0-9.]+rem\]/);
    expect(area).not.toMatch(/\bmin-h-|\bh-auto|\bh-fit/);
    expect(area).toContain('overflow-hidden');
    // The area is always rendered; only its list changes, and the list is keyed by card.
    expect(CARDS).toContain('<ul key={front?.id} data-welcome-trait-list');
  });

  it('spins the five cards in 5 s in total (owner instruction), and has no timer while paused', () => {
    expect(WELCOME_SLIDE_MS * WELCOME_SLIDESHOW_CARDS.length).toBe(5000);
    expect(CARDS).toContain('const running = !reduced && !paused && turnsLeft > 0');
    // Stepping by hand also pauses, so the timer cannot carry a reading player on.
    expect(CARDS).toMatch(/const step = useCallback\(\(\) => \{[\s\S]*?setPaused\(true\)/);
  });

  it('under reduced motion shows a still deck with the current card\'s traits: no timer, no animation', () => {
    expect(CARDS).toContain('!reduced && !paused');
    const css = readFileSync('src/app/globals.css', 'utf8');
    const blocks = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]!).join('\n');
    expect(blocks).toMatch(/\.welcome-trait \{\s*animation: none;/);
    // The pop-in plays once and is never infinite.
    const trait = css.match(/@utility welcome-trait \{([\s\S]*?)\}/)![1]!;
    expect(trait).not.toMatch(/infinite/);
  });
});

describe('the pages are the original six, in their original order, plus the location page', () => {
  const scenes = readFileSync('src/components/start/WelcomeScenes.tsx', 'utf8');
  it('orders the scenes as before 800e58e8 with the card slideshow second per the owner; plus the location page and the iOS-only reminders page', () => {
    const ids = [...scenes.matchAll(/id: '([a-z]+)', Component/g)].map((m) => m[1]);
    // The original ids were welcome, discover, collect, garden, board, explore; `cards` is the slideshow version of `collect`.
    expect(ids.filter((id) => id !== 'region' && id !== 'reminders')).toEqual(['welcome', 'cards', 'discover', 'garden']);
    expect(ids.filter((id) => id === 'region')).toHaveLength(1);
    expect(ids).toHaveLength(6); // welcome, cards, discover, garden, region, reminders (the Field Board and Your First Find pages were removed)
  });

  it('keeps the original titles', () => {
    for (const title of ['Welcome to Plantdex', 'Photograph. Check. Record.', 'Grow your garden']) {
      expect(scenes, title).toContain(title);
    }
    expect(CARDS).toContain('Collect the deck');
    expect(scenes).not.toContain('Meet the Field Board');
    expect(scenes).not.toContain('Your First Find');
  });
});

describe('the reminders page (owner request): asked in the welcome, only in the iOS wrapper', () => {
  const REM = readFileSync('src/components/start/WelcomeReminders.tsx', 'utf8');
  const SCN = readFileSync('src/components/start/WelcomeScenes.tsx', 'utf8');
  it('is a native-only scene after the location page, and the shell reads the filtered list', () => {
    expect(SCN).toMatch(/id: 'reminders', Component: WelcomeReminders, nativeOnly: true/);
    expect(SCN.indexOf("id: 'region'")).toBeLessThan(SCN.indexOf("id: 'reminders'"));
    expect(SCN).toContain('export const ACTIVE_SCENES');
    expect(readFileSync('src/components/start/WelcomeIntro.tsx', 'utf8')).toContain('ACTIVE_SCENES as SCENES');
  });
  it('asks the phone only from its key, reuses the first-find rules and storage, and never overrides a saved choice', () => {
    expect(REM).toContain('Turn on reminders (recommended)');
    expect(REM).toContain('shouldOnboard');
    expect(REM).toContain('markAsked(scope)');
    expect(REM).toContain('grantedPrefs');
    expect(REM.indexOf('native.request()')).toBeGreaterThan(REM.indexOf('onClick={() => void turnOn()}') > -1 ? REM.indexOf('markAsked(scope)') : 0);
    // Nothing is requested on mount.
    expect(REM).not.toMatch(/useEffect/);
  });
  it('says what reminders are in the app\'s own limits and never promises promotions', () => {
    expect(REM).toContain('Up to three reminders a day, between 10am and 7pm');
    expect(REM).toContain('Never promotional');
  });
});
