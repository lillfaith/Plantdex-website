'use client';

import { RegionChooser } from '@/components/regions/RegionChooser';
import { useRegionScope } from '@/lib/region-scope';
import { selectionLabel } from '@/lib/region-selection';
import { useRegionSelection } from '@/lib/region-selection-store';
import { MICRO_LABEL } from '../ui/accents';

/**
 * Where Explore looks, changeable from the profile as well as from Explore itself. It is the same chooser and the same
 * stored choice (per account scope), so the two can never disagree. A collapsed disclosure, because it is a setting and
 * not a reading of the collection: the summary says what is chosen, the body changes it.
 */
export function RegionPreferenceSection() {
  const { selection, ready } = useRegionSelection(useRegionScope());
  return (
    <details className="panel p-4 sm:p-5" data-region-profile>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
        <span className="min-w-0">
          <span className={`${MICRO_LABEL} block text-violet-300`}>Your regions</span>
          <span className="mt-0.5 block truncate text-sm font-bold text-violet-100">{ready ? selectionLabel(selection) : 'Loading'}</span>
        </span>
        <span className="shrink-0 text-sm font-bold text-gold-300 underline underline-offset-2">Change</span>
      </summary>
      <div className="mt-3">
        <RegionChooser idPrefix="profile" />
      </div>
    </details>
  );
}
