'use client';

import { useId } from 'react';
import { track } from '@/lib/analytics';
import { useRegionScope } from '@/lib/region-scope';
import {
  chooseEverywhere, isEverywhere, setState, toggleRegion,
} from '@/lib/region-selection';
import { useRegionSelection } from '@/lib/region-selection-store';
import { ECO_REGIONS, statesForRegions } from '@/lib/species-regions';

/**
 * Choosing regions: any of the owner's ten, optionally one state, or Everywhere.
 *
 * NO LOCATION. Nothing here asks the browser for a position, reads an address or detects anything: it is ten buttons and
 * a list. The choice only decides which plants Explore LISTS. It is remembered on this device, per account, and the
 * scanner never reads it, so a find anywhere is recorded the same way.
 *
 * `region_selected` / `region_cleared` carry no region: `track()` takes one parameter on purpose.
 */
export function RegionChooser({ idPrefix }: { idPrefix?: string }) {
  const { selection, ready, update } = useRegionSelection(useRegionScope());
  const uid = useId();
  const stateId = `${idPrefix ?? uid}-state`;
  const everywhere = isEverywhere(selection);
  const states = statesForRegions(selection.regions);

  return (
    <div data-region-chooser>
      <button
        type="button"
        aria-pressed={everywhere}
        disabled={!ready}
        onClick={() => {
          update(chooseEverywhere);
          track('region_cleared');
        }}
        className={`hx-chip w-full !flex-row !justify-center gap-2 px-3 text-sm font-bold ${everywhere ? 'hx-chip--on' : ''}`}
      >
        Everywhere
        <span className="text-xs font-semibold opacity-80">all plants, no region list</span>
      </button>

      <p className="mt-3 mb-1.5 text-[0.72rem] font-extrabold tracking-[0.12em] text-violet-100 uppercase">Choose one or more regions</p>
      <ul className="grid grid-cols-2 gap-2">
        {ECO_REGIONS.map((region) => {
          const on = selection.regions.includes(region.code);
          return (
            <li key={region.code}>
              <button
                type="button"
                aria-pressed={on}
                disabled={!ready}
                onClick={() => {
                  update((s) => toggleRegion(s, region.code));
                  track('region_selected');
                }}
                className={`hx-chip h-full w-full px-2 text-center text-[0.8rem] leading-tight font-bold ${on ? 'hx-chip--on' : ''}`}
              >
                {region.name}
              </button>
            </li>
          );
        })}
      </ul>

      <label htmlFor={stateId} className="mt-4 block text-[0.72rem] font-extrabold tracking-[0.12em] text-violet-100 uppercase">
        Narrow to one state (optional)
      </label>
      <select
        id={stateId}
        disabled={!ready}
        value={selection.state ?? ''}
        onChange={(e) => update((s) => setState(s, e.target.value || null))}
        className="mt-1.5 min-h-11 w-full rounded-lg border border-violet-700 bg-plum-900 px-3 text-base text-violet-100 disabled:opacity-60"
      >
        <option value="">Any state</option>
        {states.map((st) => (
          <option key={st.code} value={st.code}>{st.name}</option>
        ))}
      </select>

      <p className="mt-3 text-xs leading-relaxed text-violet-300">
        Your choice only decides which plants are listed. It never blocks a find anywhere, and it changes nothing you have already
        collected. Remembered on this device only: Plantdex never asks for your location.
      </p>
    </div>
  );
}
