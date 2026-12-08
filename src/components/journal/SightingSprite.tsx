'use client';

import { companionAvailable } from '@/lib/plant-sprites';
import { stageForState } from '@/lib/garden';
import { useHerbdex } from '@/state/HerbdexProvider';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';

/**
 * The plant's existing pixel companion beside a recorded sighting, drawn at the player's CURRENT growth stage for that card (`stageForState`, the same
 * mapping the Garden and the profile use), so every entry for a plant, repeat sightings included, shows the plant as it has grown since. A species with
 * no sprite yet shows the shared coming-soon placeholder. Decorative: the entry's own heading names the plant. Reads state; writes nothing.
 */
export function SightingSprite({ herbId, name, size = 'h-14 w-14' }: { herbId: string; name: string; size?: string }) {
  const { state } = useHerbdex();
  const stage = stageForState(state, herbId) ?? 'sprout';
  return (
    <span className={`flex shrink-0 items-end justify-center rounded-lg bg-plum-700/70 ${size}`} data-sighting-sprite>
      {companionAvailable(herbId) ? (
        <PlantSprite herbId={herbId} alt="" stage={stage} fit frozen className="w-full" />
      ) : (
        <CompanionPlaceholder alt={`${name}: companion coming soon`} className="h-full w-full" />
      )}
    </span>
  );
}
