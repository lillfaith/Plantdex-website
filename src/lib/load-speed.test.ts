import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Measured on the built export at 390px with the CPU 4x slower and a 1.6 Mbit link: the Home page carried a 462 KB logo drawn 120 px wide (it was 54% of the
 * page's bytes), and the Collection grid asked the browser to lay out and paint all 125 tiles at once. These pin both fixes.
 */
describe('load speed', () => {
  it('the Home logo is a small WebP, not a 462 KB PNG drawn at a quarter of its width', () => {
    expect(statSync('public/plantdex-logo.webp').size).toBeLessThan(80 * 1024);
    const home = readFileSync('src/app/page.tsx', 'utf8');
    expect(home).toContain("assetPath('/plantdex-logo.webp')");
    expect(home).not.toContain('plantdex-logo.png');
  });
  it('Collection tiles below the first screenful are not laid out until they scroll near', () => {
    const grid = readFileSync('src/components/herbdex/HerbGrid.tsx', 'utf8');
    expect(grid).toContain("index < 8 ? undefined : 'hx-offscreen'");
    expect(readFileSync('src/app/globals.css', 'utf8')).toMatch(/\.hx-offscreen \{ content-visibility: auto; contain-intrinsic-size: auto 17rem; \}/);
  });
  it('link prefetch stays on: turning it off doubled navigation latency when measured', () => {
    expect(readFileSync('src/components/SiteNav.tsx', 'utf8')).not.toMatch(/prefetch=\{false\}/);
  });
});
