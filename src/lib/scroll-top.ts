/**
 * Back to the beginning of the page: what tapping the tab you are already on does. Smooth, unless the player asked the system for reduced motion,
 * and never a reload (Scan alone starts over with a reload, because it holds photos and a consent step). Pure side effect on the window; safe to call anywhere.
 */
export function scrollToTop(): void {
  if (typeof window === 'undefined') return;
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
}

/** The same page? `/garden` and `/garden/` are one location, and a query or hash does not make a different page. */
export function samePage(pathname: string, href: string): boolean {
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  return norm(pathname) === norm(href.split(/[?#]/)[0] ?? href);
}
