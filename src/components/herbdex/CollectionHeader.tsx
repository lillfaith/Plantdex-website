'use client';

import { useHerbdex } from '@/state/HerbdexProvider';
import { overallProgress } from '@/lib/collection-progress';
import { PlantdexIcon } from '../icons/PlantdexIcon';

/**
 * The top of the Collection: the title and one overall figure ("3 of 125 found"). The trophy and the profile mark are the shell's fixed corner pair beside it. Level, XP and the
 * other counts live on Home and the Profile; nothing here awards anything, and the figure is the same `overallProgress` the Profile reads.
 */
export function CollectionHeader() {
  const { state, ready } = useHerbdex();
  const overall = overallProgress(state);
  return (
    <header className="pr-[8.5rem]" data-collection-header="true">
      <h2 className="font-display flex min-h-[54px] items-center text-[2rem] leading-none font-extrabold text-ivory-100">Collection</h2>
      <p className="flex items-center gap-1.5 text-base text-ivory-100" data-collection-found="true">
        <PlantdexIcon name="laurel" className="text-sm text-gold-400" aria-hidden="true" />
        <span className="tabular-nums">{ready ? overall.discovered : 0} of {overall.total} found</span>
      </p>
    </header>
  );
}
