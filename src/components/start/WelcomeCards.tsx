'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { assetPath } from '@/lib/asset-path';
import { ringTransform, signedOffset } from '@/lib/card-ring';
import { getPrintedCard } from '@/lib/deck';
import { nextSlide, WELCOME_SLIDE_MS, WELCOME_SLIDESHOW_CARDS } from '@/lib/welcome-pages';
import type { Herb } from '@/lib/types';

/**
 * PAGE 2 OF THE WELCOME: THE HOME PAGE'S CARD SPREAD, TURNING BY ITSELF.
 *
 * It is the same ring the Home page deals (`CardShowcase`, same geometry from `card-ring.ts`, same five
 * cards), driven by a timer instead of a finger. It is a picture of printed cards and nothing else: it
 * imports no store, so it cannot record a discovery, pay XP or unlock anything.
 *
 * MOTION RULES, because the welcome is the first thing a player sees:
 *   - `prefers-reduced-motion` gets a STILL fan (card 1 in front), no timer and no transition.
 *   - A hidden tab does no work: the timer is stopped on `visibilitychange` and restarted on return.
 *   - It is not infinite. It turns through three rounds of the five cards and then rests; "Play" starts
 *     another three. "Pause" stops it at any time, which a moving page owes to anybody who needs it.
 */

const ROUNDS = 3;

const noopSubscribe = () => () => {};
function subscribeReducedMotion(listener: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}
const reducedMotionNow = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function usePrefersReducedMotion(): boolean {
  // The server snapshot is "reduced", so the static HTML is the still arrangement.
  return useSyncExternalStore(
    typeof window === 'undefined' ? noopSubscribe : subscribeReducedMotion,
    reducedMotionNow,
    () => true,
  );
}

export function WelcomeCards() {
  const cards = WELCOME_SLIDESHOW_CARDS.map((id) => getPrintedCard(id)).filter((card): card is Herb => !!card);
  const count = cards.length;
  const reduced = usePrefersReducedMotion();
  const [selected, setSelected] = useState(0);
  // How many turns are left in the current run. Zero is resting.
  const [turnsLeft, setTurnsLeft] = useState(ROUNDS * count);
  const [paused, setPaused] = useState(false);

  const running = !reduced && !paused && turnsLeft > 0;

  useEffect(() => {
    if (!running) return;
    let timer: number | null = null;
    const stop = () => {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (document.hidden) return;
      timer = window.setInterval(() => {
        setSelected((current) => nextSlide(current, count));
        setTurnsLeft((left) => Math.max(0, left - 1));
      }, WELCOME_SLIDE_MS);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [running, count]);

  const toggle = useCallback(() => {
    if (running) {
      setPaused(true);
    } else {
      setPaused(false);
      setTurnsLeft(ROUNDS * count);
    }
  }, [running, count]);

  const front = cards[selected] ?? cards[0];

  return (
    <>
      <p className="text-[0.72rem] font-bold tracking-[0.28em] text-gold-300 uppercase">&#9670; The deck &#9670;</p>
      <h2
        id="welcome-title"
        tabIndex={-1}
        className="font-display mt-1 text-[1.7rem] leading-tight font-bold text-gold-plate"
        style={{ outline: 'none' }}
      >
        Collect the deck
      </h2>

      <div
        data-welcome-cards
        data-running={running ? 'true' : 'false'}
        role="img"
        aria-label={`A spread of ${count} Plantdex cards: ${cards.map((card) => card.commonName).join(', ')}.`}
        className="relative mx-auto mt-3 h-[17rem] w-full max-w-sm overflow-x-clip select-none [--card-w:8.5rem] [--ring-r:6.5rem]"
      >
        <ul aria-hidden="true">
          {cards.map((card, index) => {
            const offset = signedOffset(index, selected, count);
            const depth = Math.abs(offset);
            return (
              <li
                key={card.id}
                style={{ transform: ringTransform(offset), zIndex: 20 - depth }}
                className="absolute top-1/2 left-1/2 w-[var(--card-w)] transition-transform duration-700 ease-out motion-reduce:transition-none"
              >
                <span
                  className={`card-frame block overflow-hidden rounded-xl ${depth === 0 ? 'shadow-card-lift' : 'shadow-card'}`}
                >
                  <Image
                    src={assetPath(card.thumb)}
                    alt=""
                    width={178}
                    height={288}
                    draggable={false}
                    priority={depth === 0}
                    className="w-full"
                  />
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <p aria-hidden="true" className="mt-1 min-h-[1.25rem] text-sm font-bold text-violet-50">
        {front ? `${front.commonName} · Card ${front.cardNumber}` : ''}
      </p>
      <p className="mx-auto mt-2 max-w-[19rem] text-sm leading-relaxed text-violet-100">
        Every plant you really find unlocks its card, with its rarity and what the printed deck says about it.
      </p>

      {!reduced && (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={!running}
          className="tap-44 mt-1 inline-flex items-center justify-center rounded px-3 text-xs font-bold tracking-[0.1em] text-violet-200 uppercase transition-colors hover:text-white"
        >
          {running ? 'Pause' : 'Play'}
          <span className="sr-only"> the card slideshow</span>
        </button>
      )}
    </>
  );
}
