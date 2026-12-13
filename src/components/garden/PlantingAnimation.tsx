'use client';

import { useEffect } from 'react';
import { SeedPacket } from '../seedshelf/SeedPacket';
import { packetForSpecies, PLANTING_MS, SEED_COUNT, SOIL_COUNT, seedStartMs, PLANTING_TIMELINE } from '@/lib/planting';
import './planting.css';

/**
 * The planting animation, drawn directly over one bed. 1.5 s, pixel art, once: packet, seeds, soil, one gold sparkle (`planting.css` holds the timing).
 * It is decoration (`aria-hidden`); the Garden announces the result separately. The caller does not mount it under reduced motion, so the saved result
 * shows at once, and `onDone` fires when the 1.5 s are up so the caller can reveal its prompt.
 *
 * When the species' art is pending, `artPending` swaps the final beat: the sparkle lands on a planted seed mound instead of a sprite.
 */
export function PlantingAnimation({ scientificName, artPending, onDone }: { scientificName: string; artPending: boolean; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, PLANTING_MS);
    return () => clearTimeout(timer);
  }, [onDone]);
  return (
    <span aria-hidden="true" className="plant-fx" data-planting-fx={artPending ? 'seed' : 'sprite'} style={{ ['--fx-total' as string]: `${PLANTING_MS}ms` }}>
      <span className="plant-fx__packet" style={{ ['--packet-ms' as string]: `${PLANTING_TIMELINE.packetEnd}ms` }}>
        <SeedPacket recipe={packetForSpecies(scientificName)} alt="" />
      </span>
      {Array.from({ length: SEED_COUNT }, (_, i) => (
        <span key={`seed-${i}`} className="plant-fx__seed" style={{ ['--delay' as string]: `${seedStartMs(i)}ms`, ['--dx' as string]: `${-12 + (i - 1.5) * 3}px` }} />
      ))}
      {Array.from({ length: SOIL_COUNT }, (_, i) => (
        <span key={`soil-${i}`} className="plant-fx__soil" style={{ ['--delay' as string]: `${PLANTING_TIMELINE.seedsEnd + i * 20}ms`, ['--dx' as string]: `${(i - 2) * 6}px` }} />
      ))}
      {artPending && <span className="plant-fx__mound" />}
      <span className="plant-fx__sparkle" style={{ ['--delay' as string]: `${PLANTING_TIMELINE.soilEnd}ms` }} />
    </span>
  );
}
