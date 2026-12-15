'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { scrollToTop } from '@/lib/scroll-top';

/** A World section tab. Tapping the one you are already on brings you back to the top of its page instead of doing nothing. */
export function WorldTabLink({ href, current, id, children }: { href: string; current: boolean; id: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`rc-tab ${current ? 'rc-tab--cur' : ''}`}
      data-world-tab={id}
      onClick={current ? (event) => { event.preventDefault(); scrollToTop(); } : undefined}
    >
      {children}
    </Link>
  );
}
