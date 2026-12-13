import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const nav = readFileSync('src/components/SiteNav.tsx', 'utf8');
const code = nav.replace(/\/\*[\s\S]*?\*\//g, '');
const css = readFileSync('src/app/globals.css', 'utf8');

describe('primary navigation (D2.3: five tabs)', () => {
  it('keeps the label "Collection": renaming it is the owner\'s decision', () => {
    expect(code).toMatch(/label: 'Collection'/);
    expect(code).not.toMatch(/label: 'Cards'/);
  });

  it('is exactly Home, Collection, Scan, World, Explore, and the Scan tab is the raised key', () => {
    const labels = [...code.matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
    expect(labels).toEqual(['Home', 'Collection', 'Scan', 'World', 'Explore']);
    expect(code).toMatch(/scan: true/);
    expect(code).not.toMatch(/NEXT_PUBLIC_NAV_LAYOUT|MORE_HREFS/);
  });

  it('Explore stays lit for Quests and Journal, which lost their own tabs, and World for its three views and the trail', () => {
    expect(code).toMatch(/also: \['\/quests', '\/journal'\]/);
    expect(code).toMatch(/label: 'World', icon: 'garden', also: \['\/seasons', '\/seed-shelf', '\/habitats', '\/quests\/habitats'\]/);
    // Explore lists six tiles in three rows; Quests is reached from Home, so it has no tile here.
    const hrefs = [...readFileSync('src/app/learn/page.tsx', 'utf8').matchAll(/href: '([^']+)'/g)].map((m) => m[1]);
    expect(hrefs).toEqual(['/learn/plants', '/journal', '/seasons', '/learn/preparations', '/learn/glossary', '/safety']);
  });

  it('Scan has a resting state and a DISTINCT selected state', () => {
    expect(css).toMatch(/\.d2-tab\.scan \.key \{[^}]*background: var\(--d2-gold-500\)/);
    expect(css).toMatch(/\.d2-tab\.scan\[aria-current='page'\] \.key \{[^}]*background: var\(--d2-ivory\)/);
  });

  it('keeps the safe-area padding, publishes its measured height, and hides for keyboard, dialogs and the reveal', () => {
    expect(css).toMatch(/\.nav-bar \{ padding-bottom: env\(safe-area-inset-bottom/);
    expect(code).toMatch(/--d2-nav-total/);
    expect(css).toMatch(/body:has\(dialog:modal\) :is\(\.nav-bar, \.d2-sticky\)/);
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toMatch(/viewportFit: 'cover'/);
  });

  it('does not put the Field Board in the bar', () => {
    expect(code).not.toMatch(/leaderboard/);
  });

  it('StickyAction derives its clearance from measured controls, never a fixed number', () => {
    const sticky = readFileSync('src/components/ui/StickyAction.tsx', 'utf8');
    expect(sticky).toMatch(/--d2-bar-h/);
    expect(sticky).toMatch(/offsetHeight/);
    expect(css).toMatch(/--d2-clear-b: calc\(var\(--d2-bar-h\) \+ max\(var\(--d2-scan-rise\) - var\(--d2-bar-h\), 0px\) \+ var\(--d2-nav-total\) \+ 16px\)/);
  });
});
