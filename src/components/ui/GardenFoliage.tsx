import { FOLIAGE_COLOURS, FOLIAGE_H, FOLIAGE_RUNS, FOLIAGE_W } from '@/lib/pixel-garden-foliage';

/** TEST flag: low pixel tufts and small blossom stems on the garden's open grass. Off unless set to 'on'. */
export function gardenFoliageOn(): boolean {
  return process.env.NEXT_PUBLIC_GARDEN_FOLIAGE === 'on';
}

const PATHS: Array<[string, string]> = (() => {
  const by = new Map<string, string>();
  for (const [c, x, y, n] of FOLIAGE_RUNS) by.set(c, `${by.get(c) ?? ''}M${x} ${y}h${n}v1h-${n}z`);
  return [...by].map(([c, d]) => [FOLIAGE_COLOURS[c]!, d]);
})();

/** Decoration only: no hit area, no label, painted under the plants and their stakes. */
export function GardenFoliage() {
  if (!gardenFoliageOn()) return null;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-garden-foliage
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
      viewBox={`0 0 ${FOLIAGE_W} ${FOLIAGE_H}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      {PATHS.map(([fill, d]) => (
        <path key={fill} fill={fill} d={d} />
      ))}
    </svg>
  );
}
