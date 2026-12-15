'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { assetPath } from '@/lib/asset-path';
import type { TrailView } from '@/lib/field-quests-view';
import type { StopStatus } from '@/lib/quest-entry';
import { TRAIL_LANDMARKS, TRAIL_MAP, trailLifeSrc, trailOutlineSrc } from '@/lib/trail-map-art';

type Stop = TrailView['stops'][number];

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

/** One state marker: a drawn tick for a finished stop, a gold dot for the current one, a quiet violet ring for an open one. */
function StateMark({ status }: { status: StopStatus }) {
  if (status === 'done') return <span className="text-gold-300"><Tick size={10} /></span>;
  if (status === 'current') return <span aria-hidden="true" className="block h-2 w-2 rounded-full bg-gold-400" />;
  return <span aria-hidden="true" className="block h-2 w-2 rounded-full border border-violet-300/80" />;
}


const LIFE = ['ripple-a', 'ripple-b', 'sway-0-a', 'sway-0-b', 'sway-1-a', 'sway-1-b', 'sway-2-a', 'sway-2-b', 'glow'] as const;

/**
 * Three small idle details drawn as transparent layers the size of the map, so they line up with the artwork at any width: two ripples on
 * the pond, three taller meadow stems that lean one source pixel, and a warm halo round the lantern. Decorative only: no pointer events, no
 * text, and nothing that touches the path, the current-stop outline or the ticks. Motion lives in `field-quests.css`; with reduced motion
 * the same layers are a still frame.
 */
export function TrailLife() {
  return (
    <div aria-hidden="true" data-trail-life className="pointer-events-none absolute inset-0">
      {LIFE.map((name) => (
        // eslint-disable-next-line @next/next/no-img-element -- decorative overlay in the map's own pixel grid
        <img
          key={name}
          src={assetPath(trailLifeSrc(name))}
          alt=""
          data-life={name}
          className={`fq-life fq-life-${name} absolute inset-0 h-full w-full`}
          style={{ imageRendering: 'pixelated' }}
          draggable={false}
        />
      ))}
    </div>
  );
}

/**
 * The illustrated trail overview. The picture is one authored 192x144 scene, scaled with nearest-neighbour so its pixels stay square, and
 * carries no labels or state. Everything that changes is drawn here from quest state, in layers over the picture: the gold outline that
 * follows the current scene's silhouette (its own transparent image), a short name label with a tick, gold dot or quiet ring, and, separate
 * from both, a transparent link over each landmark as the hit area. Following a link changes nothing about which stop the quest recommends.
 */
export function TrailMap({ stops }: { stops: readonly Stop[] }) {
  const { width, height, src } = TRAIL_MAP;
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const current = stops.find((stop) => stop.status === 'current');
  const rootRef = useRef<HTMLDivElement>(null);
  // The loops run only while the map is on screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) el.dataset.paused = entry.isIntersecting ? 'false' : 'true';
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={rootRef}
      data-paused="false"
      className="relative w-full overflow-hidden rounded-2xl border border-violet-600/50 bg-plum-900"
      style={{ aspectRatio: `${width} / ${height}` }}
      data-trail-map
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export, and the one place that needs nearest-neighbour scaling */}
      <img
        src={assetPath(src)}
        alt="Illustrated map of the Georgia Habitat Trail: a dirt path winding between woodland, meadow, wetland, wayside and a small fenced garden."
        width={width}
        height={height}
        className="block h-full w-full"
        style={{ imageRendering: 'pixelated' }}
        draggable={false}
      />
      <TrailLife />
      {current && (
        // eslint-disable-next-line @next/next/no-img-element -- a decorative overlay in the same pixel grid as the map
        <img
          src={assetPath(trailOutlineSrc(current.habitat))}
          alt=""
          aria-hidden="true"
          data-current-outline={current.habitat}
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ imageRendering: 'pixelated' }}
          draggable={false}
        />
      )}
      {stops.map((stop) => {
        const box = TRAIL_LANDMARKS[stop.habitat];
        return (
          <Link
            key={stop.habitat}
            href={stop.href}
            aria-label={stop.ariaLabel}
            data-map-marker={stop.habitat}
            data-status={stop.status}
            className="absolute focus-visible:outline-2 focus-visible:outline-white"
            style={{ left: pct(box.x, width), top: pct(box.y, height), width: pct(box.w, width), height: pct(box.h, height) }}
          />
        );
      })}
      {stops.map((stop) => {
        const box = TRAIL_LANDMARKS[stop.habitat];
        return (
          <span
            key={stop.habitat}
            aria-hidden="true"
            data-map-label={stop.habitat}
            data-status={stop.status}
            className={`pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[0.72rem] leading-none font-bold whitespace-nowrap ${
              stop.status === 'current'
                ? 'border-gold-400 bg-plum-950/90 text-gold-300'
                : stop.status === 'done'
                  ? 'border-gold-400/60 bg-plum-950/85 text-violet-50'
                  : 'border-violet-400/60 bg-plum-950/80 text-violet-100'
            }`}
            style={{ left: pct(box.lx, width), top: pct(box.ly, height) }}
          >
            <StateMark status={stop.status} />
            {stop.label}
          </span>
        );
      })}
    </div>
  );
}

const THUMB_SRC = 44; // CSS px
const CROP = 34; // native map pixels shown in one circle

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
