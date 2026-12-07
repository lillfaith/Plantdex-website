import Link from 'next/link';

/**
 * "See the physical deck": a plain wayfinding link for surfaces that are not one of the four
 * `DeckCta` placements (the welcome, the scan outcome). It always opens `/shop`, which resolves
 * the honest state itself (`isCommerceLive()`: not-on-sale when unconfigured). The label never
 * says buy, price, stock or delivery, and it fires no analytics event of its own, so the
 * four-placement funnel stays a fixed set.
 */
export const PHYSICAL_DECK_LABEL = 'See the physical deck';
export const PHYSICAL_DECK_HREF = '/shop';

export function PhysicalDeckLink({ className = '' }: { className?: string }) {
  return (
    <Link href={PHYSICAL_DECK_HREF} className={className}>
      {PHYSICAL_DECK_LABEL}
    </Link>
  );
}
