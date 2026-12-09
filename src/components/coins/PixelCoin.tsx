/** A golden pixel coin: an 8x8 grid of hard-edged squares, painted from deck gold tokens. Decorative. */
const ROWS = [
  '..oooo..',
  '.ohhhho.',
  'ohhgggho',
  'ohgddggo',
  'ohgddggo',
  'ohgggggo',
  '.oggggo.',
  '..oooo..',
];
const FILL: Record<string, string> = {
  o: 'var(--color-gold-500)',
  h: 'var(--color-gold-300)',
  g: 'var(--color-gold-400)',
  d: 'var(--color-gold-500)',
};

export function PixelCoin({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 8 8" aria-hidden="true" focusable="false" shapeRendering="crispEdges" className={className}>
      {ROWS.flatMap((row, y) =>
        [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={FILL[c]} />)),
      )}
    </svg>
  );
}
