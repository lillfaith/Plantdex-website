'use client';

import { useRef, useState } from 'react';
import { StatePicker } from '@/components/quests/StatePicker';
import { track } from '@/lib/analytics';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { selectionForState, stateChipLabel } from '@/lib/state-selection';
import { stateByCode } from '@/lib/species-regions';
import type { CoarseStateResult } from '@/lib/welcome-location';

/**
 * THE WELCOME'S LOCATION PAGE: which state's plants should Plantdex show first?
 *
 * Two builds of one page. With `NEXT_PUBLIC_WELCOME_LOCATION` off (every default build) it only offers the
 * state picker and says plainly that Plantdex reads no location. With it on, it also offers "Use my
 * location", which asks the phone once, coarsely, and only after the player taps.
 *
 * WHAT IS KEPT. Only the state the player confirms, through the same per-account region store the profile's
 * state row uses. The position itself never reaches this file: `askForCoarseState` returns a state code or a
 * reason and nothing else, so there is no coordinate here to store, send or log. Nothing is written until a
 * state is confirmed, and no failure blocks the Next button.
 *
 * THE BUILD FLAG IS READ INLINE IN THE `if`, not through a constant, so the bundler can evaluate it and drop
 * the dynamic import (and with it the only geolocation code) from a build with the flag off.
 */

type Phase =
  | { readonly step: 'idle' }
  | { readonly step: 'asking' }
  | { readonly step: 'found'; readonly code: string }
  | { readonly step: 'fallback'; readonly reason: 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'outside' };

const FALLBACK_COPY: Record<'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'outside', string> = {
  denied: 'No problem, location stays off. Choose your state yourself instead.',
  unavailable: 'Your phone could not work out where it is just now. Choose your state yourself instead.',
  timeout: 'That took too long. Choose your state yourself instead.',
  unsupported: 'Location is not available here. Choose your state yourself instead.',
  outside: 'You do not seem to be in a state Plantdex covers yet. Choose one yourself instead.',
};

async function readCoarseState(): Promise<CoarseStateResult> {
  if (process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on') {
    const mod = await import('@/lib/welcome-location');
    return mod.askForCoarseState();
  }
  return { kind: 'unsupported' };
}

export function WelcomeRegion() {
  const { selection, ready, update } = useRegionSelection(useRegionScope());
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [chosenHere, setChosenHere] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const asking = useRef(false);
  const locationOn = process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on';

  const savedName = ready && selection.state ? stateChipLabel(selection) : null;

  async function askForLocation() {
    if (asking.current) return;
    asking.current = true;
    setPhase({ step: 'asking' });
    const result = await readCoarseState();
    asking.current = false;
    if (result.kind === 'state') setPhase({ step: 'found', code: result.code });
    else setPhase({ step: 'fallback', reason: result.kind });
    if (result.kind !== 'state') setPickerOpen(true);
  }

  function confirm(code: string) {
    update(() => selectionForState(code));
    track('region_selected');
    setChosenHere(true);
    setPhase({ step: 'idle' });
  }

  const found = phase.step === 'found' ? stateByCode(phase.code) : null;

  return (
    <>
      <p className="text-[0.72rem] font-bold tracking-[0.28em] text-gold-300 uppercase">&#9670; Your corner of the world &#9670;</p>
      <h2
        id="welcome-title"
        tabIndex={-1}
        className="font-display mt-1 text-[1.7rem] leading-tight font-bold text-gold-plate"
        style={{ outline: 'none' }}
      >
        {locationOn ? 'Find plants near you' : 'Choose your state'}
      </h2>

      <div data-welcome-region className="welcome-prop mx-auto mt-3 w-full max-w-[19rem] px-4 py-3 text-left text-sm leading-relaxed text-violet-100">
        {locationOn ? (
          <>
            <p className="font-bold text-violet-50">Why Plantdex asks</p>
            <p className="mt-1">
              Plants differ from state to state. Your location lets Plantdex guess your state, so the plants and quests it
              shows first are ones that grow near you.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-violet-200">
              <li>Asked once, only when you tap the button, and only roughly.</li>
              <li>Turned into a state name on this phone. Plantdex does not save, send or share the position.</li>
              <li>Only the state you confirm is kept, on this device. Change it any time in your profile.</li>
            </ul>
          </>
        ) : (
          <p>
            Plants differ from state to state, so Plantdex shows the ones recorded in yours first. You choose it.
            Plantdex does not read your location. Change it any time in your profile.
          </p>
        )}
      </div>

      <div className="mx-auto mt-3 w-full max-w-[19rem]" aria-live="polite">
        {chosenHere && savedName ? (
          <p data-welcome-region-saved className="rounded-xl border border-gold-500/50 bg-plum-950/50 px-3 py-2 text-sm font-bold text-gold-200">
            Saved: {savedName}. You can change this any time.
          </p>
        ) : phase.step === 'asking' ? (
          <p className="text-sm font-bold text-violet-100">Finding your state&hellip;</p>
        ) : found ? (
          <div>
            <p className="text-sm text-violet-100">
              It looks like you are in <strong className="text-gold-200">{found.name}</strong>. Near a state line this guess can be
              wrong, so check it.
            </p>
            <button
              type="button"
              onClick={() => confirm(found.code)}
              className="arcade-key mx-auto mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
            >
              Use {found.name}
            </button>
            {pickerOpen ? (
              <div className="mt-2 flex justify-center">
                <StatePicker />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="tap-44 mt-1 inline-flex w-full items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
              >
                Choose a different state
              </button>
            )}
          </div>
        ) : (
          <>
            {phase.step === 'fallback' && (
              <p data-welcome-region-fallback className="mb-2 text-sm text-violet-100">{FALLBACK_COPY[phase.reason]}</p>
            )}
            {locationOn && phase.step === 'idle' && (
              <button
                type="button"
                onClick={() => void askForLocation()}
                className="arcade-key mx-auto inline-flex min-h-12 w-full items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
              >
                Use my location
              </button>
            )}
            {locationOn && phase.step === 'idle' && !pickerOpen ? (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="tap-44 mt-1 inline-flex w-full items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
              >
                Choose a state instead
              </button>
            ) : (
              <div className="flex flex-col items-center gap-1">
                {savedName && !chosenHere && <p className="text-xs text-violet-200">Currently: {savedName}</p>}
                <StatePicker />
              </div>
            )}
          </>
        )}
      </div>
      {chosenHere ? null : (
        <p className="mx-auto mt-2 max-w-[19rem] text-xs text-violet-300">You can skip this. Nothing here is required.</p>
      )}
    </>
  );
}
