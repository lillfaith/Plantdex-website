'use client';

import type { ReactNode } from 'react';
import { assetPath } from '@/lib/asset-path';
import type { HabitatTrailView } from '@/lib/habitat-trail-view';
import { TRAIL_LANDMARKS, TRAIL_MAP, trailOutlineSrc } from '@/lib/trail-map-art';
import { Tick, TrailLife } from './TrailMap';
import './habitat-trail-map.css';

/**
 * THE INTERACTIVE HABITAT MAP (Habitats tab). The same authored 192x144 pixel-art scene the Field Quests trail uses (path, woodland, pond, meadow, wayside, fenced garden),
 * with its five terrains independently tappable: each opens its habitat collection through `onSelect`. Completed habitats carry a small gold tick, the next recommended one a
 * gold outline that pulses three times and rests.
 *
 * BUILT AS LAYERS SO IT CAN GROW. From the bottom: the picture, its idle life (ripples, sway, lantern glow), `foliage`, `companions`, the state marks and the next-habitat outline,
 * `atmosphere`, then the tap targets. The three slots are empty today and are where progressive foliage, discovered plant companions, and weather or time of day will go; each is
 * positioned in the picture's own coordinates, so a future layer needs no new geometry. Nothing about them is implemented yet.
 */
export function HabitatTrailMap({
  trail,
  onSelect,
  foliage,
  companions,
  atmosphere,
}: {
  trail: HabitatTrailView;
  onSelect: (habitat: string) => void;
  foliage?: ReactNode;
  companions?: ReactNode;
  atmosphere?: ReactNode;
}) {
  const { width, height, src } = TRAIL_MAP;
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const next = trail.stops.find((stop) => stop.status === 'current');
  return (
    <div className="htm" data-habitat-map data-paused="false">
      <div className="htm__stage" data-map-layers="picture life foliage companions marks atmosphere targets">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static export, and the one place that needs nearest-neighbour scaling */}
        <img
          src={assetPath(src)}
          alt={`Pixel-art map of the ${trail.name.replace(/ Habitat Trail$/, '')} habitat trail: a dirt path winding between woodland, meadow, a pond, a wayside and a small fenced garden.`}
          width={width}
          height={height}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
          draggable={false}
        />
        <TrailLife />
        {foliage && <div data-layer="foliage" className="pointer-events-none absolute inset-0">{foliage}</div>}
        {companions && <div data-layer="companions" className="pointer-events-none absolute inset-0">{companions}</div>}
        {next && (
          // eslint-disable-next-line @next/next/no-img-element -- decorative overlay in the map's own pixel grid
          <img src={assetPath(trailOutlineSrc(next.habitat))} alt="" aria-hidden="true" data-next-outline={next.habitat} className="htm__next" draggable={false} />
        )}
        {trail.stops.map((stop) => {
          const box = TRAIL_LANDMARKS[stop.habitat];
          return (
            <span key={stop.habitat} aria-hidden="true" className="htm__mark" data-mark={stop.habitat} data-status={stop.status} style={{ left: pct(box.cx, width), top: pct(box.cy, height) }}>
              {stop.status === 'done' && <Tick size={10} />}
            </span>
          );
        })}
        {atmosphere && <div data-layer="atmosphere" className="pointer-events-none absolute inset-0">{atmosphere}</div>}
        {trail.stops.map((stop) => {
          const box = TRAIL_LANDMARKS[stop.habitat];
          return (
            <button
              key={stop.habitat}
              type="button"
              aria-label={stop.ariaLabel}
              data-map-target={stop.habitat}
              data-status={stop.status}
              onClick={() => onSelect(stop.habitat)}
              className="htm__hit"
              style={{ left: pct(box.x, width), top: pct(box.y, height), width: pct(box.w, width), height: pct(box.h, height) }}
            />
          );
        })}
      </div>
    </div>
  );
}

/** "3 of 5 habitats completed" (or "explored"), with a pip per habitat. */
export function HabitatTrailProgress({ done, total, word = 'explored' }: { done: number; total: number; word?: 'explored' | 'completed' }) {
  return (
    <p className="htp" data-trail-progress>
      <span aria-hidden="true" className="htp__pips">
        {Array.from({ length: total }, (_, i) => <i key={i} className="htp__pip" data-on={i < done ? 'true' : 'false'} />)}
      </span>
      <span>{done} of {total} habitats {word}</span>
    </p>
  );
}
