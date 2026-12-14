'use client';

import { stateByCode } from '@/lib/species-regions';
import { useHomeArea } from '@/state/useHomeArea';

/**
 * The profile's switch for the saved home area: shows what is kept and removes it in one tap. Renders nothing when there is none.
 * Removing it stops the weather and identification requests from carrying a point (they read it from here), and leaves the chosen
 * region alone. Nothing is stored on a server for this to delete; the area lives on this device only.
 */
export function HomeAreaRow() {
  const { area, clear } = useHomeArea();
  if (!area) return null;
  const state = stateByCode(area.state)?.name ?? area.state;
  const label = area.town ? `${area.town}, ${state}` : state;
  return (
    <div data-home-area className="flex min-h-12 w-full items-center gap-3 px-1 text-base font-semibold text-violet-50">
      <span aria-hidden="true">Location</span>
      <span className="ml-auto min-w-0 truncate text-sm text-violet-200">
        {label}
        <span className="sr-only">{area.source === 'device' ? ', from your phone' : ', chosen by you'}</span>
      </span>
      <button
        type="button"
        onClick={clear}
        className="tap-44 shrink-0 rounded px-2 text-sm font-bold text-gold-300 underline-offset-2 hover:text-white hover:underline"
      >
        Remove
        <span className="sr-only"> saved location</span>
      </button>
    </div>
  );
}
