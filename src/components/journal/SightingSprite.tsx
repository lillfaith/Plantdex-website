'use client';

import { companionAvailable, contentFit, spriteFor } from '@/lib/plant-sprites';
import { stageForState } from '@/lib/garden';
import { useHerbdex } from '@/state/HerbdexProvider';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';

/**
 * The plant's existing pixel companion beside a recorded sighting, drawn at the player's CURRENT growth stage for that card (`stageForState`, the same
 * mapping the Garden and the profile use), so every entry for a plant, repeat sightings included, shows the plant as it has grown since. A species with
 * no sprite yet shows the shared coming-soon placeholder. Decorative: the entry's own heading names the plant. Reads state; writes nothing. `bare` drops the dark tile so the Journal can seat it on its own lavender one.
 */
export function SightingSprite({ herbId, name, size = 'h-14 w-14', bare = false }: { herbId: string; name: string; size?: string; bare?: boolean }) {
  const { state } = useHerbdex();
  const stage = stageForState(state, herbId) ?? 'sprout';
  // The bare (Journal tile) variant frames the drawn plant rather than its canvas, the way the avatar badge does (`contentFit` reads the measured ink box).
  const ink = bare ? contentFit(spriteFor(herbId, stage), 0.72) : null;
  return (
    <span className={`flex shrink-0 justify-center ${bare ? 'items-center overflow-hidden' : 'items-end rounded-lg bg-plum-700/70'} ${size}`} data-sighting-sprite>
      {companionAvailable(herbId) ? (
        <PlantSprite
          herbId={herbId}
          alt=""
          stage={stage}
          fit
          frozen
          className="w-full"
          style={ink ? { transform: `translate(${ink.translateX.toFixed(2)}%, ${ink.translateY.toFixed(2)}%) scale(${ink.scale.toFixed(3)})` } : undefined}
        />
      ) : (
        <CompanionPlaceholder alt={`${name}: companion coming soon`} className="h-full w-full" />
      )}
    </span>
  );
}
