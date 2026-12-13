'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import type { Herb } from '@/lib/types';
import { assetPath } from '@/lib/asset-path';
import { REVEAL_MS } from '@/lib/planting';
import './planting.css';

/**
 * The plant's card, popped up before a Seed Shelf planting. It records nothing and awards nothing: the card is already in the collection (a packet can be
 * planted only once its card is collected), so this only SHOWS it. It holds for `REVEAL_MS`, then planting begins by itself; a tap on "Plant it" or on the
 * backdrop begins it at once. Under reduced motion the caller skips it altogether.
 */
export function PlantingCardReveal({ herb, onContinue }: { herb: Herb; onContinue: () => void }) {
  const done = useRef(false);
  const latest = useRef(onContinue);
  const button = useRef<HTMLButtonElement>(null);
  const go = () => {
    if (done.current) return;
    done.current = true;
    latest.current();
  };
  useEffect(() => {
    latest.current = onContinue;
  });
  useEffect(() => {
    button.current?.focus();
    const timer = setTimeout(() => {
      if (done.current) return;
      done.current = true;
      latest.current();
    }, REVEAL_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="plant-reveal" role="dialog" aria-modal="true" aria-label={`${herb.commonName} card`} data-planting-reveal="true" onClick={go}>
      <div className="plant-reveal__stage">
        <div className="plant-reveal__card">
          <Image
            src={assetPath(herb.image)}
            alt={`Plantdex card ${herb.cardNumber}: ${herb.commonName} (${herb.scientificName})`}
            width={800}
            height={1295}
            priority
          />
        </div>
      </div>
      <p className="plant-reveal__name">{herb.commonName}</p>
      <p className="plant-reveal__sci">{herb.scientificName}</p>
      <button ref={button} type="button" className="plant-reveal__go" onClick={go}>
        Plant it
      </button>
    </div>
  );
}
