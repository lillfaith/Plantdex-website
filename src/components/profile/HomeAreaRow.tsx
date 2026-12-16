'use client';

import { useState } from 'react';
import { EmbeddedLocationSetup } from '@/components/start/WelcomeRegion';
import { stateByCode } from '@/lib/species-regions';
import { useHomeArea } from '@/state/useHomeArea';

/**
 * The profile's Location row: what is kept, a way to remove it, and (with location on in this build) a way to SET IT UP OR CHANGE IT at any time.
 *
 * WHY THIS EXISTS. The location question used to be asked in exactly one place, the welcome's region page, once. Anyone who had already seen
 * or skipped the welcome (an upgrade from 1.0.0, a tester, a player who tapped Skip or Remove) had no way back to it, so their Garden weather and
 * While You Were Away notes stayed off for good. Opening this row shows the SAME page (`EmbeddedLocationSetup`, without its welcome headings): the
 * "Set up automatically" key is still the only thing that asks the phone, and still only when tapped.
 * Removing the area stops the weather and identification requests from carrying a point and leaves the chosen region alone. Nothing is stored on a
 * server for this to delete; the area lives on this device only.
 */
export function HomeAreaRow() {
  const { area, clear } = useHomeArea();
  const [open, setOpen] = useState(false);
  const locationOn = process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on';
  if (!area && !locationOn) return null;
  const state = area ? (stateByCode(area.state)?.name ?? area.state) : null;
  const label = area && state ? (area.town ? `${area.town}, ${state}` : state) : 'Not set';
  return (
    <div data-home-area className="w-full px-1 text-base font-semibold text-violet-50">
      <div className="flex min-h-12 w-full items-center gap-3">
        <span aria-hidden="true">Location</span>
        <span className="ml-auto min-w-0 truncate text-sm text-violet-200">
          {label}
          {area && <span className="sr-only">{area.source === 'device' ? ', from your phone' : ', chosen by you'}</span>}
        </span>
        {locationOn && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((one) => !one)}
            data-home-area-setup
            className="tap-44 shrink-0 rounded px-2 text-sm font-bold text-gold-300 underline-offset-2 hover:text-white hover:underline"
          >
            {open ? 'Done' : area ? 'Change' : 'Set up'}
            <span className="sr-only"> location</span>
          </button>
        )}
        {area && (
          <button
            type="button"
            onClick={clear}
            className="tap-44 shrink-0 rounded px-2 text-sm font-bold text-gold-300 underline-offset-2 hover:text-white hover:underline"
          >
            Remove
            <span className="sr-only"> saved location</span>
          </button>
        )}
      </div>
      {locationOn && open && (
        <div data-home-area-panel className="pb-3">
          <EmbeddedLocationSetup />
        </div>
      )}
    </div>
  );
}
