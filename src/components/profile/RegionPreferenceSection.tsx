'use client';

import { StatePicker } from '@/components/quests/StatePicker';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { MICRO_LABEL } from '../ui/accents';

/**
 * The player's state, from the profile: the same picker and the same stored choice as Field Quests and World -> Habitats, so the three
 * can never disagree. It only changes what is browsed. It never starts a trail and never touches progress.
 *
 * LEGACY. An earlier build let a player choose ecological regions with no state. That choice does not map to one state (a region spans
 * several), so it is left exactly as saved and the player is asked to choose a state themselves. Nothing is converted for them.
 */
export function RegionPreferenceSection() {
  const { selection, ready } = useRegionSelection(useRegionScope());
  const legacyRegionsOnly = ready && selection.state === null && selection.regions.length > 0;
  return (
    <section className="panel p-4 sm:p-5" data-region-profile aria-labelledby="profile-state-label">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p id="profile-state-label" className={`${MICRO_LABEL} text-violet-300`}>Your state</p>
          <p className="mt-0.5 text-xs text-violet-200">Changes what you browse in Habitats and Field Quests. It never starts a trail.</p>
        </div>
        <StatePicker />
      </div>
      {legacyRegionsOnly && (
        <p className="mt-3 rounded-xl border border-gold-500/40 bg-plum-950/50 px-3 py-2 text-sm text-violet-100" data-legacy-regions-note>
          You saved a set of regions in an earlier version, and that does not match one state. Choose a state above to browse by state; until
          you do, your saved regions keep filtering Habitats.
        </p>
      )}
    </section>
  );
}
