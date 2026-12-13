import Link from 'next/link';
import { assetPath } from '@/lib/asset-path';
import type { FieldQuestsView, StopStatus } from '@/lib/quest-entry';
import { TRAIL_LANDMARKS, TRAIL_MAP } from '@/lib/trail-map-art';

type Stop = FieldQuestsView['stops'][number];

/** The tick used by every "complete" mark here: drawn, never a glyph, so it cannot turn into an emoji on some phones. */
export function Tick({ size = 12 }: { size?: number }) {
  return (
    <svg viewBox="0 0 10 10" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true">
      <polyline points="1.5,5.5 4,8 8.5,2" />
    </svg>
  );
}

const RING: Record<StopStatus, string> = {
  done: 'border-violet-400/70',
  current: 'border-gold-400 shadow-[0_0_0_2px_rgb(255_213_74_/_0.35)]',
  open: 'border-violet-600/70',
};

/**
 * The illustrated trail overview. The picture is one authored 192x144 scene, scaled with nearest-neighbour so its pixels stay square, and
 * carries no labels or state. Everything that changes (the gold marker, the ticks) is drawn here from quest state, over the picture.
 * Each marker is a link to that habitat's section of the trail; following it changes nothing about which stop the quest recommends.
 */
export function TrailMap({ stops }: { stops: readonly Stop[] }) {
  const { width, height, src } = TRAIL_MAP;
  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-violet-600/50 bg-plum-900"
      style={{ aspectRatio: `${width} / ${height}` }}
      data-trail-map
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export, and the one place that needs nearest-neighbour scaling */}
      <img
        src={assetPath(src)}
        alt="Illustrated map of the Georgia Habitat Trail: a dirt path winding past woodland, meadow, wetland, wayside and garden."
        width={width}
        height={height}
        className="block h-full w-full"
        style={{ imageRendering: 'pixelated' }}
        draggable={false}
      />
      {stops.map((stop) => {
        const box = TRAIL_LANDMARKS[stop.habitat];
        const pct = (n: number, of: number) => `${(n / of) * 100}%`;
        return (
          <Link
            key={stop.habitat}
            href={stop.href}
            aria-label={stop.ariaLabel}
            data-map-marker={stop.habitat}
            data-status={stop.status}
            className="group absolute focus-visible:outline-2 focus-visible:outline-white"
            style={{ left: pct(box.x, width), top: pct(box.y, height), width: pct(box.w, width), height: pct(box.h, height) }}
          >
            {stop.status === 'current' && (
              <span aria-hidden="true" className="absolute inset-1 rounded-xl border-2 border-gold-400 shadow-[0_0_0_1px_rgb(42_26_69_/_0.8)]" />
            )}
            <span
              aria-hidden="true"
              className={`absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                stop.status === 'done'
                  ? 'border-gold-300 bg-plum-950/85 text-gold-300'
                  : stop.status === 'current'
                    ? 'border-gold-400 bg-gold-400 text-plum-950'
                    : 'border-violet-400/80 bg-plum-950/70 text-transparent'
              }`}
            >
              {stop.status === 'done' ? <Tick size={12} /> : stop.status === 'current' ? <span className="block h-2 w-2 rounded-full bg-plum-950" /> : <span className="block h-1.5 w-1.5 rounded-full bg-violet-300/80" />}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

const THUMB_SRC = 44; // CSS px
const CROP = 32; // native map pixels shown in one circle

/** The five habitats as circles, each a crop of the map around its landmark, so the picture and the controls are the same art. */
export function TrailCircles({ stops }: { stops: readonly Stop[] }) {
  const { width, height, src } = TRAIL_MAP;
  const scale = THUMB_SRC / CROP;
  return (
    <ul className="mt-3 grid grid-cols-5" aria-label="Trail stops" data-trail-circles>
      {stops.map((stop) => {
        const box = TRAIL_LANDMARKS[stop.habitat];
        const x = Math.round(Math.min(Math.max(box.cx - CROP / 2, 0), width - CROP) * scale * 1000) / 1000;
        const y = Math.round(Math.min(Math.max(box.cy - CROP / 2, 0), height - CROP) * scale * 1000) / 1000;
        return (
          <li key={stop.habitat} className="flex min-w-0 justify-center">
            <Link
              href={stop.href}
              aria-label={stop.ariaLabel}
              data-circle={stop.habitat}
              data-status={stop.status}
              className="flex min-h-11 w-full min-w-0 flex-col items-center gap-1 rounded-lg px-0.5 py-0.5 focus-visible:outline-2 focus-visible:outline-white"
            >
              <span className="relative block shrink-0" style={{ width: THUMB_SRC, height: THUMB_SRC }}>
                <span
                  aria-hidden="true"
                  className={`block overflow-hidden rounded-full border-2 ${RING[stop.status]} ${stop.status === 'open' ? 'opacity-90' : ''}`}
                  style={{
                    width: THUMB_SRC,
                    height: THUMB_SRC,
                    backgroundImage: `url(${assetPath(src)})`,
                    backgroundSize: `${width * scale}px ${height * scale}px`,
                    backgroundPosition: `${-x}px ${-y}px`,
                    backgroundOrigin: 'border-box',
                    imageRendering: 'pixelated',
                  }}
                />
                {stop.status === 'done' && (
                  <span aria-hidden="true" className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-plum-950 bg-gold-400 text-plum-950">
                    <Tick size={10} />
                  </span>
                )}
              </span>
              <span className={`text-center text-xs leading-tight font-semibold wrap-anywhere ${stop.status === 'current' ? 'text-gold-300' : 'text-violet-100'}`}>
                {stop.label}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
