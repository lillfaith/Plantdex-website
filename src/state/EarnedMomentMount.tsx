'use client';

import { EarnedMomentHost } from '@/components/ui/EarnedMomentHost';
import { useHerbdex } from './HerbdexProvider';
import { PRINTED_DECK_SIZE } from '@/lib/deck';

/**
 * Connects the provider's authoritative earned-moment queue to the host. Mount once in the shell,
 * inside `HerbdexProvider`. It renders nothing when the queue is empty.
 */
export function EarnedMomentMount() {
  const { earnedMoments, acknowledgeMoment, discoveredCount, masteredCount } = useHerbdex();
  // The next adventure comes from the committed collection, not from a script: more to find, or (the whole deck found) the habitats.
  const adventure =
    discoveredCount < PRINTED_DECK_SIZE
      ? { href: '/scan', label: 'Find your next plant', note: `${masteredCount} mastered \u00b7 ${discoveredCount} of ${PRINTED_DECK_SIZE} found` }
      : { href: '/learn', label: 'Explore the habitats', note: `${masteredCount} of ${PRINTED_DECK_SIZE} mastered` };
  return <EarnedMomentHost moments={earnedMoments} onAcknowledge={acknowledgeMoment} adventure={adventure} />;
}
