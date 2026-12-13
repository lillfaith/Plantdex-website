import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  REVEAL_BEATS,
  REVEAL_TOTAL_MS,
  createHapticOnce,
  gardenPlantHref,
  phaseAt,
  plantIdFromHash,
  resultAt,
  revealPlays,
} from './card-reveal-beats';
import { firstQuestActions, REWARD_LINE, EARN_LINE } from './first-quest-copy';
import { applyDiscovery } from './herbdex-reducer';
import { emptyState } from './herbdex-state';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const CELEBRATION = readFileSync('src/components/herbdex/DiscoveryCelebration.tsx', 'utf8');
const PANEL = readFileSync('src/components/scan/ScanPanel.tsx', 'utf8');
const CSS = readFileSync('src/app/globals.css', 'utf8');
const full = { awarded: true, reducedMotion: false, skipped: false };

describe('reveal rhythm', () => {
  it('is 0-180, 180-550, 550-900, 900-1200 and nothing waits beyond that', () => {
    expect(REVEAL_BEATS).toEqual({
      focus: { from: 0, to: 180 },
      turn: { from: 180, to: 550 },
      pop: { from: 550, to: 900 },
      settle: { from: 900, to: 1200 },
    });
    expect(REVEAL_TOTAL_MS).toBe(1200);
    expect(phaseAt(0, full)).toBe('focus');
    expect(phaseAt(200, full)).toBe('turn');
    expect(phaseAt(600, full)).toBe('pop');
    expect(phaseAt(950, full)).toBe('settle');
    expect(phaseAt(1200, full)).toBe('done');
  });

  it('full, skipped and reduced-motion arrivals land on the IDENTICAL result', () => {
    const fullEnd = resultAt(phaseAt(5000, full));
    const skippedEnd = resultAt(phaseAt(0, { ...full, skipped: true }));
    const reducedEnd = resultAt(phaseAt(0, { ...full, reducedMotion: true }));
    expect(skippedEnd).toEqual(fullEnd);
    expect(reducedEnd).toEqual(fullEnd);
    expect(fullEnd).toEqual({ cardFaceUp: true, spritePlaced: true, countersSettled: true, actionsVisible: true });
  });

  it('actions are visible in every phase: nothing waits on a beat', () => {
    for (const t of [0, 300, 700, 1000, 2000]) expect(resultAt(phaseAt(t, full)).actionsVisible).toBe(true);
  });

  it('never plays for a non-awarded outcome', () => {
    expect(revealPlays({ ...full, awarded: false })).toBe(false);
    expect(phaseAt(0, { ...full, awarded: false })).toBe('done');
  });
});

describe('the reveal is reachable only through an authoritative award', () => {
  it('the scan panel mounts the celebration only inside `if (outcome.awarded)`', () => {
    const code = strip(PANEL);
    const first = code.indexOf('setCelebrating({');
    expect(first).toBeGreaterThan(-1);
    expect(code.lastIndexOf('if (outcome.awarded)', first)).toBeGreaterThan(code.lastIndexOf('}\n', first - 40) - 400);
    expect(code.match(/setCelebrating\(\{/g)).toHaveLength(1);
  });

  it('a duplicate tap, refresh, back or resume cannot award twice: the reducer returns the same state', () => {
    const once = applyDiscovery(emptyState(), 'taraxacum-officinale', '2026-12-07T10:00:00.000Z');
    expect(once.result.awarded).toBe(true);
    const again = applyDiscovery(once.state, 'taraxacum-officinale', '2026-12-07T10:00:05.000Z');
    expect(again.result.awarded).toBe(false);
    expect(again.result.xpAwarded).toBe(0);
    expect(again.state).toBe(once.state);
    expect(revealPlays({ ...full, awarded: again.result.awarded })).toBe(false);
  });
});

describe('haptics and announcement', () => {
  it('fires exactly once however often it is asked', () => {
    let count = 0;
    const once = createHapticOnce(() => (count += 1));
    once();
    once();
    once();
    expect(count).toBe(1);
  });

  it('the celebration fires at most one haptic per run, on the turn, never on skip', () => {
    const code = strip(CELEBRATION);
    expect(code.match(/haptic\(/g)).toHaveLength(2);
    expect(code).toMatch(/if \(leveledUp\) haptic\('success'\);\s*else haptic\('tap'\);/);
    expect(code).toMatch(/if \(skipped\) return;/);
  });

  it('has exactly one live region, and the patch and counters are aria-hidden', () => {
    const code = strip(CELEBRATION);
    expect(code.match(/role="status"/g)).toHaveLength(1);
    expect(code).not.toMatch(/aria-live/);
    expect(code).toMatch(/pd-cel-island pd-cel-island--small mt-3" aria-hidden="true"/);
  });

  it('is the SAME result surface: no second dialog is created', () => {
    expect(strip(CELEBRATION)).not.toMatch(/<dialog|showModal/);
  });
});

describe('destination', () => {
  it('opens that exact plant in the Garden and always offers another scan', () => {
    expect(gardenPlantHref('taraxacum-officinale')).toBe('/garden#plant-taraxacum-officinale');
    expect(plantIdFromHash('#plant-taraxacum-officinale')).toBe('taraxacum-officinale');
    expect(plantIdFromHash('#plant-<script>')).toBeNull();
    expect(plantIdFromHash('#other')).toBeNull();
    const code = strip(CELEBRATION);
    // The reveal's Garden link is now "Plant in garden": the Garden opens that plant's bed and plays the planting moment (planting.test.ts).
    expect(code).toContain('Plant in garden');
    expect(code).toContain('plantingHref(herb.id)');
    // "Scan again" is the scan caller's own dismiss label (`next.dismissLabel`), shown on the last stage.
    expect(code).toContain('next.dismissLabel');
  });

  it('the Amber Ring is a link, never an automatic equip', () => {
    const code = strip(CELEBRATION);
    expect(code).toContain('Wear {firstFrame.name}');
    expect(code).not.toMatch(/saveProfile|setProfile|equip\(/);
  });

  it('the Garden answers the hash only for a planted plant and adds no state', () => {
    const garden = strip(readFileSync('src/components/garden/GardenView.tsx', 'utf8'));
    expect(garden).toContain('plantIdFromHash(window.location.hash)');
    expect(garden).toContain('.includes(id)');
    expect(garden).toContain('id={`plant-${herbId}`}');
  });
});

describe('earn before effort', () => {
  it('names the badge and frame and never an XP figure', () => {
    expect(EARN_LINE).toBe('Collect your first card and watch it take root.');
    expect(REWARD_LINE).toContain('First Find badge');
    expect(REWARD_LINE).toContain('Amber Ring');
    expect(`${EARN_LINE} ${REWARD_LINE}`).not.toMatch(/\d+\s*XP|\bXP\b/);
  });
  it('signed out: Sign in to collect + Identify only; signed in: one action', () => {
    const out = firstQuestActions({ signedIn: false, accountsConfigured: true });
    expect(out.primary.label).toBe('Sign in to collect');
    expect(out.secondary?.label).toBe('Identify only');
    const inn = firstQuestActions({ signedIn: true, accountsConfigured: true });
    expect(inn.primary).toEqual({ label: 'Find my first plant', href: '/scan' });
    expect(inn.secondary).toBeNull();
  });
});

describe('host stacking', () => {
  it('lifts the refusal above the earned card and bounds the earned card so they cannot overlap', () => {
    expect(CSS).toMatch(/body:has\(\.earned-card\) \.refusal-host \{\s*bottom: calc\(5rem \+ env\(safe-area-inset-bottom\) \+ 11rem\)/);
    const earned = CSS.slice(CSS.indexOf('.earned-card {'), CSS.indexOf('.earned-settled'));
    expect(earned).toContain('max-height: 10.5rem');
  });
});

describe('first frame', () => {
  it('has a cover that is hidden by default and shown only while pending, with a safety timeout', () => {
    expect(CSS).toMatch(/\.welcome-cover \{\s*display: none;/);
    expect(CSS).toContain("html[data-welcome='pending'] .welcome-cover");
    expect(CSS).toContain('welcome-cover-out 1ms linear 4s forwards');
    const intro = strip(readFileSync('src/components/start/WelcomeIntro.tsx', 'utf8'));
    expect(intro).toContain("setAttribute('data-welcome', 'seen')");
  });
  it('the sample Backyard Collection notice is not persistent chrome in the shell', () => {
    expect(readFileSync('src/app/layout.tsx', 'utf8')).not.toMatch(/Backyard Collection/);
  });
});
