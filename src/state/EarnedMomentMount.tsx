'use client';

import { EarnedMomentHost } from '@/components/ui/EarnedMomentHost';
import { useHerbdex } from './HerbdexProvider';
import { overallProgress } from '@/lib/collection-progress';

/**
 * Connects the provider's authoritative earned-moment queue to the host. Mount once in the shell,
 * inside `HerbdexProvider`. It renders nothing when the queue is empty.
 */
export function EarnedMomentMount() {
  const { earnedMoments, acknowledgeMoment, state } = useHerbdex();
  // Whole collectible catalogue (equals Collection 01's 45 in a default build); Field Cards are not camera-discoverable and are not counted.
  const { discovered: discoveredCount, mastered: masteredCount, total: collectibleTotal } = overallProgress(state);
  // The next adventure comes from the committed collection, not from a script: more to find, or (the whole deck found) the habitats.
  const adventure =
    discoveredCount < collectibleTotal
      ? { href: '/scan', label: 'Find your next plant', note: `${masteredCount} mastered \u00b7 ${discoveredCount} of ${collectibleTotal} found` }
      : { href: '/habitats/', label: 'Explore the habitats', note: `${masteredCount} of ${collectibleTotal} mastered` };
  return <EarnedMomentHost moments={earnedMoments} onAcknowledge={acknowledgeMoment} adventure={adventure} />;
}
