import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/app/globals.css', 'utf8');
const layout = readFileSync('src/app/layout.tsx', 'utf8');
const v11 = css.slice(css.indexOf('V1.1 NATIVE LAYOUT ROOT'));

describe('native layout root (V1.1)', () => {
  it('draws edge to edge and owns every inset', () => {
    expect(layout).toContain("viewportFit: 'cover'");
    expect(v11).toMatch(/body \{[^}]*padding-top: env\(safe-area-inset-top/);
    expect(v11).toMatch(/\[data-header-marks\][^}]*safe-area-inset-top/);
    expect(css).toMatch(/\.nav-bar \{ padding-bottom: env\(safe-area-inset-bottom/);
  });
  it('locks the root width so the layout viewport cannot widen', () => {
    expect(v11).toMatch(/html \{[^}]*overflow-x: hidden/);
    expect(v11).toMatch(/touch-action: pan-y/);
    expect(v11).toMatch(/body \{[^}]*width: 100%/);
  });
});
