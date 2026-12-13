'use client';

import Link from 'next/link';
import { trailStopsForPlant } from '@/lib/quest-entry';
import { useHerbdex } from '@/state/HerbdexProvider';

/**
 * "Related goal" on a plant profile: the Georgia trail stops this plant counts toward. Shown only while the preview gate is open and
 * only for plants on the trail. A link, not a claim: it says where the plant sits on the trail, and the trail itself says what is done.
 */
export function TrailStopNote({ herbId }: { herbId: string }) {
  const { state, ready } = useHerbdex();
  if (!ready) return null;
  const note = trailStopsForPlant(herbId, state.discoveries);
  if (!note) return null;
  const first = note.stops.find((stop) => !stop.done) ?? note.stops[0]!;
  return (
    <Link
      href={first.href}
      data-trail-stop-note
      className="mb-3 flex min-h-11 items-center gap-2 rounded-xl border border-violet-600/40 bg-violet-900/40 px-3 py-2 text-sm"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold tracking-[0.12em] text-violet-300 uppercase">Georgia Habitat Trail</span>
        <span className="block text-violet-50">
          Counts toward{' '}
          {note.stops.map((stop, i) => (
            <span key={stop.habitat}>
              {i > 0 ? ', ' : ''}
              <b className="font-bold text-[#FFE45C]">{stop.label}</b>
              {stop.done ? ' (done)' : ''}
            </span>
          ))}
        </span>
      </span>
      <span aria-hidden="true" className="text-lg text-violet-300">&rsaquo;</span>
    </Link>
  );
}
