import './world-header.css';
import Link from 'next/link';

export type WorldSection = 'garden' | 'seed-shelf' | 'habitats';

export const WORLD_SECTIONS: readonly { id: WorldSection; label: string; href: string }[] = [
  { id: 'garden', label: 'Garden', href: '/garden/' },
  { id: 'seed-shelf', label: 'Seed Shelf', href: '/seed-shelf/' },
  { id: 'habitats', label: 'Habitats', href: '/habitats/' },
];

/**
 * The World header: the page title and the three views under it. World opens on Garden; Seed Shelf and Habitats are one tap from here,
 * and the bottom World tab stays lit on all three (the nav matches their routes). Each view is its own existing route, so saved data,
 * deep links and "Visit my Garden" (which points at /garden/) are unchanged.
 */
export function WorldHeader({ active }: { active: WorldSection }) {
  return (
    <header className="world-header" data-world-header>
      <h1 className="font-display text-gold-plate text-3xl font-extrabold">World</h1>
      <nav aria-label="World sections" className="rc-tabs">
        {WORLD_SECTIONS.map((section) => {
          const current = section.id === active;
          return (
            <Link
              key={section.id}
              href={section.href}
              aria-current={current ? 'page' : undefined}
              className={`rc-tab ${current ? 'rc-tab--cur' : ''}`}
              data-world-tab={section.id}
            >
              {section.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
