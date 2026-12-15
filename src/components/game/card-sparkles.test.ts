import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SRC = readFileSync('src/components/game/CardSparkles.tsx', 'utf8');
const CSS = readFileSync('src/components/game/card-sparkles.css', 'utf8');

describe('card profile sparkles', () => {
  it('shows 7, 8 and 9 sparkles in three different arrangements', () => {
    const groups = SRC.match(/^ {2}\[\[.*\]\],?$/gm) ?? [];
    expect(groups).toHaveLength(3);
    expect(groups.map((g) => (g.match(/\[\d+, \d+, \d+\]/g) ?? []).length)).toEqual([7, 8, 9]);
    // No position is shared between two arrangements.
    const spots = groups.map((g) => new Set(g.match(/\[\d+, \d+, \d+\]/g)));
    for (let a = 0; a < 3; a += 1) for (let b = a + 1; b < 3; b += 1) for (const s of spots[a]!) expect(spots[b]!.has(s)).toBe(false);
  });

  it('is decoration only: hidden from assistive tech, not clickable, no state or clock', () => {
    expect(SRC).toContain('aria-hidden="true"');
    expect(CSS).toMatch(/\.card-sparkles \{[^}]*pointer-events: none/);
    expect(SRC).not.toMatch(/useState|useEffect|Date\.now|Math\.random/);
  });

  it('holds still under reduced motion', () => {
    expect(CSS).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.card-sparkles__group \{ animation: none/);
  });
});
