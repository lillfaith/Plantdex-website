import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(process.cwd(), 'src/components/quests/field-quests.css'), 'utf8');
const tsx = readFileSync(join(process.cwd(), 'src/components/quests/TrailMap.tsx'), 'utf8');

describe('trail map idle details', () => {
  it('only animates when motion is allowed, and the resting values are the reduced-motion frame', () => {
    const outside = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/, '');
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(outside).not.toMatch(/animation\s*:/);
    // static frame: ripples, the first pose of each stem and the glow are visible; the second poses are not
    expect(outside).toMatch(/\.fq-life \{ opacity: 0; \}/);
    expect(outside).toMatch(/\.fq-life-ripple-a, \.fq-life-ripple-b \{ opacity: 0\.75; \}/);
    expect(outside).toMatch(/\.fq-life-sway-0-a, \.fq-life-sway-1-a, \.fq-life-sway-2-a \{ opacity: 1; \}/);
    expect(outside).toMatch(/\.fq-life-glow \{ opacity: 0\.8; \}/);
  });
  it('uses the specified loop lengths: ripples 4-6s, stems 3-4s and staggered, glow 5s', () => {
    const secs = (re: RegExp) => [...css.matchAll(re)].map((m) => Number(m[1]));
    expect(secs(/fq-ripple (\d+(?:\.\d+)?)s/g).every((n) => n >= 4 && n <= 6)).toBe(true);
    const sway = new Set(secs(/fq-sway-a (\d+(?:\.\d+)?)s/g));
    expect(sway.size).toBe(3);
    for (const n of sway) expect(n >= 3 && n <= 4).toBe(true);
    expect(secs(/fq-glow (\d+(?:\.\d+)?)s/g)).toEqual([5]);
    expect(css).toMatch(/\[data-trail-map\]\[data-paused='true'\] \.fq-life \{ animation-play-state: paused; \}/);
  });
  it('the layers are decorative: hidden from assistive tech, never a hit target, and drawn under the outline and the links', () => {
    expect(tsx).toMatch(/data-trail-life className="pointer-events-none absolute inset-0"/);
    expect(tsx.indexOf('<TrailLife />')).toBeLessThan(tsx.indexOf('data-current-outline'));
    expect(tsx.indexOf('data-current-outline')).toBeLessThan(tsx.indexOf('data-map-marker'));
    expect(tsx).toMatch(/IntersectionObserver/);
  });
});
