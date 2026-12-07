import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACTIVE_PAGE_THEMES, PAGE_THEMES } from './page-themes';

const css = readFileSync('src/app/globals.css', 'utf8');
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');

/** D2.3.1: every theme is the flat midnight ground (collection one step lighter). No lights, accents or vignettes: the approved screens carry none. */
const GROUND: Record<string, string> = Object.fromEntries(PAGE_THEMES.map((t) => [t, t === 'collection' ? 'plum-900' : 'plum-950']));

describe('page themes', () => {
  it('every theme resolves to a flat d2 ground token', () => {
    expect(Object.keys(GROUND).sort()).toEqual([...PAGE_THEMES].sort());
    expect(css).toMatch(/\[data-page-theme\]\s*\{\s*--pt-a:\s*var\(--d2-plum-950\)/);
    expect(css).toMatch(/\[data-page-theme='collection'\]\s*\{\s*--pt-a:\s*var\(--d2-plum-900\)/);
    // The retired lavender regime must not come back: no light page ground, no remapped ink.
    expect(css).not.toMatch(/data-ground=['"]lavender['"]/);
  });

  it('a theme that any route or view applies is listed as active (order-independent: a listed theme may be applied by a later change)', () => {
    const files = execSync("grep -rl 'PageAtmosphere theme=' src/app src/components || true", { encoding: 'utf8' }).split('\n').filter(Boolean);
    const used = new Set<string>();
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/<PageAtmosphere theme="([a-z]+)" \/>/g)) used.add(m[1]!);
    for (const id of PAGE_THEMES) if (used.has(id)) expect(ACTIVE_PAGE_THEMES.includes(id), id).toBe(true);
  });

  it('the atmosphere is static, Safari-safe gradients: fixed, no animation, filter, blur or attachment', () => {
    const at = css.indexOf('@utility page-atmosphere');
    const block = strip(css.slice(at, css.indexOf('\n}', at)));
    expect(block).toMatch(/position:\s*fixed/);
    expect(block).not.toMatch(/animation|transition|filter|blur|background-attachment/);
    expect(block).toMatch(/pointer-events:\s*none/);
    const component = readFileSync('src/components/PageAtmosphere.tsx', 'utf8');
    expect(component).toContain('aria-hidden="true"');
  });

  it('the navigation is one solid dark plum (D2.3) with idle and selected labels that clear AA on it', () => {
    const at = css.indexOf('@utility nav-bar');
    const block = strip(css.slice(at, css.indexOf('\n}', at)));
    expect(block).not.toMatch(/backdrop|transparent|color-mix/);
    expect(block).toMatch(/background:\s*var\(--d2-plum-900\)/);
    const tok = (n: string) => css.match(new RegExp(`--d2-${n}:\\s*#([0-9a-f]{6})`))![1]!;
    const lum = (hex: string) => {
      const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi! + 0.05) / (lo! + 0.05); };
    for (const [fg, bg] of [['lav-300', 'plum-900'], ['lav-100', 'plum-800'], ['lav-300', 'plum-800'], ['ink', 'gold-500'], ['ink', 'ivory'], ['ink-2', 'ivory'], ['ink-2', 'util']] as const)
      expect(ratio(tok(fg), tok(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    const nav = readFileSync('src/components/SiteNav.tsx', 'utf8');
    expect(nav).toContain('nav-bar');
    expect(nav).not.toContain('panel-raised');
  });
});

describe('page theme refinement', () => {
  it('the atmosphere is one flat fill: no gradient, so no full-page wash can return', () => {
    const at = css.indexOf('@utility page-atmosphere');
    expect(strip(css.slice(at, css.indexOf('\n}', at)))).toMatch(/background:\s*var\(--pt-a\)/);
    expect(strip(css.slice(at, css.indexOf('\n}', at)))).not.toMatch(/gradient/);
  });
  it('the body ground is flat plum, not a stack of washes', () => {
    const at = css.indexOf('\nbody {\n  /*');
    const block = strip(css.slice(at, css.indexOf('\n}', at)));
    expect(block).toMatch(/background:\s*var\(--d2-plum-950\)/);
    expect(block).not.toMatch(/gradient/);
  });
});
