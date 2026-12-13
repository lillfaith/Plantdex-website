import { DECOR_SIZE, pixelDecor, type DecorName } from '@/lib/pixel-art';

/**
 * A little flower or tuft of grass, drawn on a tiny pixel grid. Decoration only: aria-hidden, not interactive, never animated. `scale` is the CSS pixels per
 * grid cell, so the sprite stays crisp.
 */
export function ScanAccent({ name, scale = 4, className = '' }: { name: DecorName; scale?: number; className?: string }) {
  const [w, h] = DECOR_SIZE[name];
  return (
    <span
      aria-hidden="true"
      data-scan-accent={name}
      className={`scan-accent ${className}`}
      style={{ width: w * scale, height: h * scale, backgroundImage: pixelDecor(name) }}
    />
  );
}
