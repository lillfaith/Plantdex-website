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
  it('V12: a non-scrolling scrim owns the status-bar inset, and dialogs never draw into the insets', () => {
    const v12 = css.slice(css.indexOf('V12 STATUS-BAR SCRIM'));
    expect(v12).toMatch(/body::before \{[^}]*position: fixed[^}]*height: var\(--pd-sat\)/);
    expect(v12).toMatch(/--pd-sat: env\(safe-area-inset-top/);
    expect(v12).toMatch(/dialog:modal[^{]*\{[^}]*safe|dialog:modal[^{]*\{[^}]*--pd-sat/);
  });
});
