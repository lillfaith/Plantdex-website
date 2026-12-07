'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * The shared sticky action bar (D2.3): one or two actions pinned above the bottom navigation.
 *
 * ONE PLACE FOR THE BOTTOM CLEARANCE. A fixed number of pixels hides the last item behind the bar whenever there is one (measured: up
 * to 101px at two actions with a 34px inset), so the clearance is derived from the REAL controls:
 *   clear-b = bar-h + max(scan-rise - bar-h, 0) + nav-total + 16
 * `nav-total` (safe area included) is published by SiteNav, `bar-h` by this component, and `--d2-clear-b` is computed from them in
 * globals.css; the footer and any page that needs room read it. The bar's own bottom padding includes the Scan key's rise, so the
 * raised key never covers an action.
 *
 * It measures 0 high while hidden (keyboard field focused, reveal or modal dialog open) and when a short viewport lets it join the
 * content, so the clearance collapses with it. Put it on a screen that has a dominant action; `row` places two actions side by side.
 */
export function StickyAction({ children, row = false, label }: { children: ReactNode; row?: boolean; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => {
      const fixed = getComputedStyle(el).position === 'fixed';
      root.style.setProperty('--d2-bar-h', `${fixed ? el.offsetHeight : 0}px`);
    };
    publish();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
    ro?.observe(el);
    window.addEventListener('resize', publish);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', publish);
      root.style.removeProperty('--d2-bar-h');
    };
  }, []);

  return (
    <div ref={ref} role="group" aria-label={label ?? 'Actions'} className={row ? 'd2-sticky d2-sticky--row' : 'd2-sticky'}>
      {children}
    </div>
  );
}
