'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { assetPath } from '@/lib/asset-path';
import { ringTransform, signedOffset } from '@/lib/card-ring';
import { getPrintedCard } from '@/lib/deck';
import {
  nextSlide,
  slideTraits,
  WELCOME_SLIDE_MS,
  WELCOME_SLIDESHOW_CARDS,
  WELCOME_TRAITS_LABEL,
  WELCOME_TRAITS_NOTE,
} from '@/lib/welcome-pages';
import type { Herb } from '@/lib/types';

/**
 * PAGE 3 OF THE WELCOME ("COLLECT THE DECK"): THE HOME PAGE'S CARD SPREAD, TURNING BY ITSELF.
 *
 * It is the same ring the Home page deals (`CardShowcase`, same geometry from `card-ring.ts`, same five
 * cards), driven by a timer instead of a finger. It is a picture of printed cards and nothing else: it
 * imports no store, so it cannot record a discovery, pay XP or unlock anything.
 *
 * MOTION RULES, because the welcome is the first thing a player sees:
 *   - `prefers-reduced-motion` gets a STILL fan (card 1 in front), no timer and no transition.
 *   - A hidden tab does no work: the timer is stopped on `visibilitychange` and restarted on return.
 *   - EACH CARD IS HELD FOR `WELCOME_SLIDE_MS` (4.8 s, never under 4.5 s) because it now carries up to two of its own printed
 *     Healing Traits. They sit in a FIXED-HEIGHT area, so 0, 1 or 2 of them never moves anything. They are the first two as printed,
 *     under the label "Traditional use" and the line "not medical advice": the deck's framing, never a claim.
 *   - Pause stops the timer and nothing restarts it but Play. "Next card" steps by hand and also pauses, so a player who is reading
 *     is never carried on. Under reduced motion there is no timer at all: a still deck, the current card's traits, and "Next card".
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

  const step = useCallback(() => {
    // Stepping by hand is a decision to read: it pauses, so the timer cannot carry the player past what they chose.
    setPaused(true);
    setSelected((current) => nextSlide(current, count));
  }, [count]);

  const toggle = useCallback(() => {
    if (running) {
      setPaused(true);
    } else {
      setPaused(false);
      setTurnsLeft(ROUNDS * count);
    }
  }, [running, count]);

  const front = cards[selected] ?? cards[0];
  const traits = front ? slideTraits(front) : [];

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
        className="relative mx-auto mt-3 h-[15rem] w-full max-w-sm overflow-x-clip select-none [--card-w:7.5rem] [--ring-r:5.75rem]"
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
      {/*
        THE RESERVED AREA. A fixed height whatever the card prints (0, 1 or 2 traits), so nothing above or below it can shift while the
        deck turns. Keyed by card, so each pair of traits mounts fresh and pops in once (`welcome-trait`, which reduced motion switches
        off). Not a live region: it changes every few seconds and would otherwise be read out over whatever the player is doing.
      */}
      <div data-welcome-traits className="mx-auto mt-2 h-[7.25rem] w-full max-w-[19rem] overflow-hidden">
        <p className="text-[0.72rem] font-bold tracking-[0.08em] text-violet-200 uppercase">{WELCOME_TRAITS_LABEL}</p>
        <ul key={front?.id} data-welcome-trait-list className="mt-1.5 flex min-h-[2rem] flex-wrap items-start justify-center gap-1.5">
          {traits.map((trait, index) => (
            <li
              key={trait}
              data-welcome-trait
              className="welcome-trait rounded-full border border-gold-500/60 bg-plum-900/70 px-2.5 py-0.5 text-xs font-bold text-gold-200"
              style={{ animationDelay: `${index * 420}ms` }}
            >
              {trait}
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-xs leading-snug text-violet-300">{WELCOME_TRAITS_NOTE}</p>
      </div>

      <div className="mt-1 flex items-center justify-center gap-1">
        {!reduced && (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={!running}
            className="tap-44 inline-flex items-center justify-center rounded px-3 text-xs font-bold tracking-[0.1em] text-violet-200 uppercase transition-colors hover:text-white"
          >
            {running ? 'Pause' : 'Play'}
            <span className="sr-only"> the card slideshow</span>
          </button>
        )}
        <button
          type="button"
          onClick={step}
          className="tap-44 inline-flex items-center justify-center rounded px-3 text-xs font-bold tracking-[0.1em] text-violet-200 uppercase transition-colors hover:text-white"
        >
          Next card
        </button>
      </div>
    </>
  );
}
