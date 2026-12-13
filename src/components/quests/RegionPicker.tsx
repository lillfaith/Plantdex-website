'use client';

import { track } from '@/lib/analytics';
import { launchedRegions } from '@/lib/regions';
import { useRegionScope } from '@/lib/region-scope';
import { useRegion } from '@/lib/region-store';

/**
 * Choosing a region — a `<select>`, and deliberately nothing more.
 *
 * NO GPS, NO PERMISSION PROMPT, NO IP LOOKUP. `prepareImage` has no path that returns a
 * camera's original bytes, specifically so EXIF coordinates cannot be stored; asking the
 * browser for a position to pick a plant list would trade that posture away for precision
 * the game does not need. A state is wrong only near a border, and the fix for that is
 * picking a different one.
 *
 * `region_selected` carries no region, because `track()` takes one parameter and at twenty
 * testers a region plus a timestamp is close to a name.
 */
export function RegionPicker({ className = '', variant = 'panel' }: { className?: string; variant?: 'panel' | 'compact' }) {
  // Scoped to the signed-in account, or the device when signed out. Never the default.
  const { region, ready, setRegion } = useRegion(useRegionScope());
  const regions = launchedRegions();

  if (variant === 'compact') {
    // The same select, the same store and the same analytics: only the face changes. The real control is laid transparently over the
    // visible "Georgia ›" so a tap opens the native picker, and it keeps its own accessible name.
    return (
      <div className={`relative inline-flex ${className}`} data-region-compact>
        <span
          aria-hidden="true"
          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-violet-500/60 bg-plum-900/70 px-4 text-base font-bold text-violet-50"
        >
          {region?.name ?? 'Everywhere'}
          <span className="text-lg leading-none text-violet-300">&rsaquo;</span>
        </span>
        <select
          id="region"
          aria-label="Change region"
          disabled={!ready}
          value={region?.id ?? ''}
          onChange={(event) => {
            const next = event.target.value || null;
            setRegion(next);
            track(next ? 'region_selected' : 'region_cleared');
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
        >
          <option value="">Everywhere</option>
          {regions.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={className}>
      <label
        htmlFor="region"
        className="text-xs font-bold tracking-[0.2em] text-violet-300 uppercase"
      >
        Your region
      </label>
      <select
        id="region"
        // `ready` is not the same as "no region": disabled until the first read, so the
        // control never flashes "Everywhere" at somebody who chose Georgia months ago.
        disabled={!ready}
        value={region?.id ?? ''}
        onChange={(event) => {
          const next = event.target.value || null;
          setRegion(next);
          track(next ? 'region_selected' : 'region_cleared');
        }}
        className="mt-2 min-h-11 w-full rounded-lg border border-violet-700 bg-plum-900 px-3 text-base text-violet-100 disabled:opacity-60"
      >
        {/* Short enough for a 320px select: "Everywhere &mdash; show the whole collection" was cut off mid-word. The whole collection is what "Everywhere" means. */}
        <option value="">Everywhere</option>
        {regions.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.name}
          </option>
        ))}
      </select>
      <p className="mt-2 text-xs leading-relaxed text-violet-400">
        {/*
          Said plainly because it is a real limitation today, not a detail: there is no
          server column for this yet, so the choice lives on this device.
        */}
        Remembered on this device only. Nothing about where you are is uploaded, and
        Plantdex never asks for your location.
      </p>
    </div>
  );
}
