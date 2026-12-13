import type { Metadata } from 'next';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { HABITATS, HABITAT_BLURB, HABITAT_LABEL, herbIdsInHabitat } from '@/lib/habitat';
import { GEORGIA } from '@/lib/region-species';
import { isFindable } from '@/lib/quest-board';
import type { AtlasBand } from '@/components/learn/ExploreAtlas';
import { HabitatExplorer } from '@/components/learn/HabitatExplorer';
import { ExploreQuestSection } from '@/components/quests/ExploreQuestSection';
import { WorldHeader } from '@/components/world/WorldHeader';

/** Real counts: printed cards of each habitat class that are recorded in Georgia (confirmed or likely). */
const RECORDED = new Set(GEORGIA.filter((entry) => isFindable(entry)).map((entry) => entry.herbId));
const ATLAS = HABITATS.map((habitat) => {
  const ids = herbIdsInHabitat(habitat);
  return { habitat, total: ids.length, recorded: ids.filter((id) => RECORDED.has(id)).length };
});

export const metadata: Metadata = {
  title: 'World: Habitats',
  description: 'Plantdex plants by the habitat where they usually grow, and the quest that goes with them.',
};

const CROPS: Record<string, { crop: number; flora: { name: string; width: number; left: number }[] }> = {
  woodland: { crop: 42, flora: [{ name: 'fern', width: 150, left: 244 }, { name: 'foxglove', width: 66, left: 276 }] },
  meadow: { crop: 66, flora: [{ name: 'coneflower', width: 96, left: 264 }, { name: 'rudbeckia', width: 96, left: 296 }] },
  wetland: { crop: 48, flora: [] },
  wayside: { crop: 66, flora: [] },
  garden: { crop: 66, flora: [{ name: 'phlox', width: 96, left: 268 }, { name: 'lavender', width: 90, left: 302 }] },
};
const BANDS: AtlasBand[] = ATLAS.map(({ habitat, total }) => ({
  habitat,
  label: HABITAT_LABEL[habitat],
  blurb: HABITAT_BLURB[habitat],
  total,
  recordedIds: herbIdsInHabitat(habitat).filter((id) => RECORDED.has(id)),
  ...(CROPS[habitat] ?? { crop: 48, flora: [] }),
}));


/** World -> Habitats: the quest entry, then the habitat tiles. Explore's Habitats tab opens this same page. */
export default function HabitatsPage() {
  return (
    <main id="main" data-restore="v1" className="d2-explore mx-auto max-w-[520px] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <PageAtmosphere theme="home" />
      <WorldHeader active="habitats" />
      <ExploreQuestSection />
      <HabitatExplorer bands={BANDS} />
    </main>
  );
}
