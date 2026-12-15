'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { PlantdexIcon, type IconName } from './icons/PlantdexIcon';
import { samePage, scrollToTop } from '@/lib/scroll-top';

/**
 * Primary navigation: FIVE tabs (restore/v1 gate 1: the ORIGINAL live line icons and bar, five destinations, distinct central Scan): Home, Collection, Scan, Garden, Explore.
 *
 * THE SCAN TAB IS THE VERB, AND ITS SELECTED STATE MUST DIFFER FROM ITS RESTING STATE. Resting it is a raised gold key; selected
 * (`aria-current`) the key turns ivory with a gold ring, so it reads "you are here" rather than looking permanently selected.
 * The other four share ONE active indicator (ivory top bar + tinted cell + bold underlined label); the rules are in the D2.3 block
 * of globals.css.
 *
 * EXPLORE IS /learn AND EVERYTHING THAT USED TO HAVE A SLOT OF ITS OWN. Quests, Journal and Learn were three tabs; they are now
 * destinations reached from Explore, and it is lit for all of them (`also`). Nothing was removed, only re-homed: the Learn page
 * lists them. The Field Pass (profile) is the avatar in the shell's corner cluster, not a tab.
 *
 * LABELS FIT AT 320: five labels share the bar (64px each at 320). Below 260 CSS px (text scaled to 200%) the bar goes icon-only and
 * keeps the names as accessible names. The bar's height, safe area included, is MEASURED and published as `--d2-nav-total`, which the
 * StickyAction and the footer clearance read; it is 0 while the bar is hidden (open keyboard field, reveal or any modal dialog).
 * Nothing else on a phone uses a hard-coded bottom offset.
 *
 * Above `sm` it stops being a bar and floats as a pill at the top.
 */

const LINKS: { href: string; label: string; icon: IconName; also?: string[]; not?: string[]; scan?: boolean }[] = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/herbdex', label: 'Collection', icon: 'herbdex' },
  { href: '/scan', label: 'Scan', icon: 'scan', scan: true },
  // World opens on the Garden; Seed Shelf, Habitats and the Georgia trail (reached from Habitats) keep it lit.
  { href: '/garden', label: 'World', icon: 'garden', also: ['/seasons', '/seed-shelf', '/habitats', '/quests/habitats'] },
  { href: '/learn', label: 'Explore', icon: 'compass', also: ['/quests', '/journal'], not: ['/quests/habitats'] },
];

function isActive(pathname: string, link: { href: string; also?: string[]; not?: string[] }): boolean {
  const hit = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
  if ((link.not ?? []).some(hit)) return false;
  return hit(link.href) || (link.also ?? []).some(hit);
}

export function SiteNav() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);

  // Publish the real height of the bar (0 when hidden or when it is the desktop pill) for the clearance formula.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => {
      const fixed = getComputedStyle(el).position === 'fixed';
      const h = fixed ? el.offsetHeight : 0;
      root.style.setProperty('--d2-nav-total', `${h}px`);
    };
    publish();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
    ro?.observe(el);
    window.addEventListener('resize', publish);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', publish);
      root.style.removeProperty('--d2-nav-total');
    };
  }, []);

  return (
    <nav
      ref={ref}
      aria-label="Primary"
      className="nav-bar rn-nav fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)] sm:static sm:mx-auto sm:mt-3 sm:w-[min(48rem,calc(100%-2rem))] sm:rounded-full sm:shadow-card"
    >
      <ul className="rn-list mx-auto max-w-4xl">
        {LINKS.map((link) => {
          const active = isActive(pathname, link);
          return (
            <li key={link.href} className={link.scan ? 'rn-li rn-li--scan' : 'rn-li'}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                // TAPPING SCAN WHILE ALREADY ON SCAN STARTS THE IDENTIFICATION OVER: a full reload (photos held, consent step and results all reset) at the top of the page.
                onClick={link.scan && active ? (event) => {
                  event.preventDefault();
                  window.scrollTo(0, 0);
                  window.location.reload();
                } : active && samePage(pathname, link.href) ? (event) => {
                  // TAPPING THE TAB YOU ARE ON (World on the Garden, Explore on Explore, ...) goes back to the top of the page. On a page deeper inside the tab
                  // (Habitats under World, the Plant Library under Explore) the link navigates to the tab's own page, which opens at the top.
                  event.preventDefault();
                  scrollToTop();
                } : undefined}
                className={link.scan ? 'rn-tab rn-tab--scan' : 'rn-tab'}
              >
                {link.scan ? (
                  <span className="rn-key" aria-hidden="true">
                    <PlantdexIcon name={link.icon} />
                  </span>
                ) : (
                  <PlantdexIcon name={link.icon} className="rn-ico" />
                )}
                <span className="rn-label">{link.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
