'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { whatsNext, type NextActionKind } from '@/lib/first-quest-next';

/**
 * WHAT'S NEXT, EXPLORER? A short, skippable (it is only ever a list of links) answer to "now what".
 * Reads the collection; writes nothing, awards nothing, owns no state. The choice is
 * `src/lib/first-quest-next.ts`; this file only draws it. Motion is CSS, one-shot, and listed in the
 * reduced-motion block next to it in globals.css.
 */

// 8x8 pixel icons, drawn as rects on a grid so they stay crisp at any size. '#' is ink.
const ICONS: Record<NextActionKind, readonly string[]> = {
  learn: ['.######.', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '.######.', '........'],
  master: ['..####..', '.######.', '########', '.######.', '..####..', '...##...', '..####..', '........'],
  research: ['########', '#......#', '#.####.#', '#......#', '#.####.#', '#......#', '########', '........'],
  explore: ['...##...', '..####..', '.######.', '...##...', '...##...', '...##...', '..####..', '........'],
  garden: ['..#..#..', '.###.##.', '..#.###.', '..#..#..', '..#..#..', '########', '.######.', '........'],
  scan: ['##....##', '#......#', '........', '...##...', '...##...', '........', '#......#', '##....##'],
};

function PixelIcon({ kind }: { kind: NextActionKind }) {
  const rows = ICONS[kind];
  return (
    <svg viewBox="0 0 8 8" className="wn-icon" aria-hidden="true" shapeRendering="crispEdges">
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) => (cell === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)),
      )}
    </svg>
  );
}

export function WhatsNextPanel({ herbId, compact = false }: { herbId: string; compact?: boolean }) {
  const { state, world, dailyTasks, standingTasks } = useHerbdex();
  const tasks = useMemo(() => [...dailyTasks, ...standingTasks], [dailyTasks, standingTasks]);
  const result = useMemo(() => whatsNext({ herbId, state, world, tasks }), [herbId, state, world, tasks]);
  if (!result) return null;

  const visible = compact ? result.actions.slice(0, 2) : result.actions;

  return (
    <section className="wn-panel" aria-label="What's next" data-whats-next data-first={result.first ? 'true' : 'false'}>
      <h3 className="wn-head">What&rsquo;s next, explorer?</h3>
      {result.first && (
        <ol className="wn-loop" aria-label="How Plantdex works">
          {result.loop.map((step) => (
            <li key={step.label} className="wn-step" data-state={step.state}>
              {step.label}
            </li>
          ))}
        </ol>
      )}
      {result.first && (
        <p className="wn-intro">You found your first plant. Next, learn its card, then go and find more.</p>
      )}
      <ul className="wn-tiles">
        {visible.map((action, index) => (
          <li key={action.kind} className="wn-tile" data-primary={index === 0 ? 'true' : 'false'}>
            <Link href={action.href} className="wn-link">
              <span className="wn-art">
                <PixelIcon kind={action.kind} />
              </span>
              <span className="wn-text">
                <span className="wn-title">{action.title}</span>
                <span className="wn-detail">{action.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {result.note && <p className="wn-note">{result.note}</p>}
    </section>
  );
}
