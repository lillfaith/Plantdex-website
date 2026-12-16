'use client';

import { PlantdexIcon } from '../icons/PlantdexIcon';

/**
 * THE STARTER TRAIL: three stamps that tie the welcome slides, the tour and the first scan into one path.
 * Purely visual progress through onboarding. It awards nothing and stores nothing; the stamps are what the
 * player has just done (met Plantdex, took the tour) and the one thing left (try plant ID).
 */
const STAMPS = ['Meet Plantdex', 'Take the tour', 'Try plant ID'] as const;

export function StarterTrail({ done }: { done: 1 | 2 }) {
  return (
    <ol aria-label={`Starter trail, ${done} of 3 done`} data-starter-trail={done} className="mt-2 flex items-start justify-center gap-1.5">
      {STAMPS.map((label, index) => {
        const state = index < done ? 'done' : index === done ? 'next' : 'later';
        return (
          <li key={label} data-stamp={state} className="flex w-[5.2rem] flex-col items-center text-center">
            <span
              aria-hidden="true"
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-lg ${
                state === 'done'
                  ? 'border-gold-400 bg-gold-500/25 text-gold-300'
                  : state === 'next'
                    ? 'border-pink-accent bg-plum-700/70 text-violet-50'
                    : 'border-violet-600 text-violet-400'
              }`}
            >
              <PlantdexIcon name={state === 'done' ? 'sprout' : 'scan'} className="text-base" />
            </span>
            <span className={`mt-1 text-[0.72rem] leading-tight font-bold ${state === 'later' ? 'text-violet-300' : 'text-violet-50'}`}>
              {label}
              <span className="sr-only">{state === 'done' ? ', done' : state === 'next' ? ', next' : ''}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
