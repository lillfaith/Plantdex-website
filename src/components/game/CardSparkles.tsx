import './card-sparkles.css';

/**
 * LITTLE DIM YELLOW SPARKLES ROUND THE CARD ON A CARD PROFILE (owner, 2026-12-15).
 *
 * Four-point stars, 7 to 9 at a time, in three different arrangements that take turns (7, then 8, then 9, each in different places: corners and edges
 * of the card). Subtle on purpose: small, dim, a soft glow. Pure decoration: `aria-hidden`, `pointer-events: none`, no state, no data and no clock read.
 * The motion is CSS only (`card-sparkles.css`, kept out of globals.css so the shared 'no infinite loops' guards stay strict; this loop is an explicit owner request); under `prefers-reduced-motion` the first arrangement is simply held, still.
 */
const GROUPS: readonly (readonly (readonly [number, number, number])[])[] = [
  // [left %, top %, size px]
  [[7, 5, 9], [86, 22, 7], [6, 42, 8], [14, 74, 7], [93, 90, 9], [30, 99, 7], [72, 2, 8]],
  [[92, 7, 8], [21, 15, 7], [94, 52, 9], [9, 66, 8], [86, 80, 7], [4, 94, 8], [58, 100, 7], [47, 1, 8]],
  [[26, 3, 7], [95, 30, 8], [4, 22, 9], [92, 68, 7], [18, 88, 9], [78, 97, 8], [7, 55, 7], [88, 11, 7], [50, 99, 8]],
];

export function CardSparkles() {
  return (
    <div aria-hidden="true" data-card-sparkles="true" className="card-sparkles">
      {GROUPS.map((group, g) => (
        <div key={g} className="card-sparkles__group" data-sparkle-group={g} data-sparkle-count={group.length} style={{ ['--group-delay' as string]: `${g * 5}s` }}>
          {group.map(([left, top, size], i) => (
            <span
              key={i}
              className="card-sparkles__star"
              style={{ left: `${left}%`, top: `${top}%`, width: size + 4, height: size + 4, ['--twinkle-delay' as string]: `${(i * 0.7) % 2.4}s` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
