'use client';

import { useEffect, useRef, useState } from 'react';
import { StatePicker } from '@/components/quests/StatePicker';
import { track } from '@/lib/analytics';
import { applyLocationResult, saveManualArea } from '@/lib/home-area';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateChipLabel } from '@/lib/state-selection';
import { stateByCode } from '@/lib/species-regions';
import { useHomeArea } from '@/state/useHomeArea';
import type { Place } from '@/lib/home-places';
import type { CoarseStateResult } from '@/lib/welcome-location';

/**
 * THE WELCOME'S LOCATION PAGE: where should Plantdex assume you are?
 *
 * Two builds of one page. With `NEXT_PUBLIC_WELCOME_LOCATION` off (every default build) it only offers the state
 * picker and says Plantdex reads no location. With it on, it explains four uses in plain words and offers
 * "Allow location" and "Not now", then falls back to choosing a state (and, optionally, a nearby city and town).
 *
 * THE ORDER IS THE POINT. The explanation is on screen first; the OS prompt follows only a tap on "Allow location".
 * "Not now", a denial, a timeout and an unsupported platform all land on the same manual step, with no nag and no
 * way for any of it to block Next: the app is fully usable with no area at all.
 *
 * WHAT IS KEPT. A home area (`home-area.ts`): the state, and a point rounded to 0.1 degree (about 11 km) when there
 * is one. The raw reading never reaches this file: `askForCoarseState` already returns it rounded. The state is also
 * selected as the region, through the same store the profile's state row uses.
 *
 * THE BUILD FLAG IS READ INLINE IN THE `if`, not through a constant, so the bundler can evaluate it and drop the
 * dynamic import (and with it the only geolocation code) from a build with the flag off.
 */

type Phase =
  | { readonly step: 'idle' }
  | { readonly step: 'asking' }
  | { readonly step: 'located'; readonly code: string }
  | { readonly step: 'manual'; readonly why: 'declined' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'outside' };

const MANUAL_INTRO: Record<'declined' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'outside', string> = {
  declined: 'No problem. Choose your state instead, and a nearby city if you like.',
  denied: 'No problem, location stays off. Choose your state instead, and a nearby city if you like.',
  unavailable: 'Your phone could not work out where it is just now. Choose your state instead.',
  timeout: 'That took too long. Choose your state instead.',
  unsupported: 'Location is not available here. Choose your state instead.',
  outside: 'You do not seem to be in a state Plantdex covers yet. Choose one instead.',
};

async function readCoarseState(): Promise<CoarseStateResult> {
  if (process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on') {
    const mod = await import('@/lib/welcome-location');
    return mod.askForCoarseState();
  }
  return { kind: 'unsupported' };
}

const USES = [
  'Accurate “While You Were Away” weather notes.',
  'Your Garden’s weather and time of day.',
  'Choosing your region for you.',
  'Better plant identification later.',
] as const;

export function WelcomeRegion() {
  const scope = useRegionScope();
  const { selection, ready } = useRegionSelection(scope);
  const { area } = useHomeArea();
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [places, setPlaces] = useState<readonly Place[]>([]);
  const [city, setCity] = useState('');
  const [town, setTown] = useState('');
  const [savedManual, setSavedManual] = useState(false);
  const asking = useRef(false);
  const locationOn = process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on';
  const state = ready ? selection.state : null;
  const manual = !locationOn || phase.step === 'manual';

  // The city list is loaded only when the manual step is showing and a state is chosen.
  useEffect(() => {
    if (!locationOn || !manual || !state) return;
    let cancelled = false;
    void import('@/lib/home-places').then((mod) => {
      if (!cancelled) setPlaces(mod.placesInState(state));
    });
    return () => {
      cancelled = true;
    };
  }, [locationOn, manual, state]);

  async function allowLocation() {
    if (asking.current) return;
    asking.current = true;
    setPhase({ step: 'asking' });
    const result = await readCoarseState();
    asking.current = false;
    if (result.kind === 'state' && applyLocationResult(scope, result, Date.now()) === 'saved') {
      track('region_selected');
      setPhase({ step: 'located', code: result.code });
    } else {
      setPhase({ step: 'manual', why: result.kind === 'state' ? 'unavailable' : result.kind });
    }
  }

  function saveArea() {
    if (!state) return;
    const place = places.find((one) => one.name === city);
    saveManualArea(scope, { state, town: town || place?.name, point: place ? { lat: place.lat, lon: place.lon } : null }, Date.now());
    setSavedManual(true);
  }

  const located = phase.step === 'located' ? stateByCode(phase.code) : null;
  const stateName = state ? stateChipLabel(selection) : null;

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
            <p className="font-bold text-violet-50">Your location is used for:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {USES.map((use) => (
                <li key={use}>{use}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-violet-200">
              Only an approximate spot (about 7 miles) is kept, on this phone. It goes to our weather and plant-identification
              services to do these things, never to advertisers and never for tracking. Optional. Remove it any time in your
              profile.
            </p>
          </>
        ) : (
          <p>
            Plants differ from state to state, so Plantdex shows the ones recorded in yours first. You choose it.
            Plantdex does not read your location. Change it any time in your profile.
          </p>
        )}
      </div>

      <div className="mx-auto mt-3 w-full max-w-[19rem]" aria-live="polite">
        {locationOn && phase.step === 'idle' && (
          <>
            <button
              type="button"
              onClick={() => void allowLocation()}
              className="arcade-key mx-auto inline-flex min-h-12 w-full items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
            >
              Allow location
            </button>
            <button
              type="button"
              onClick={() => setPhase({ step: 'manual', why: 'declined' })}
              className="tap-44 mt-1 inline-flex w-full items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
            >
              Not now
            </button>
          </>
        )}

        {phase.step === 'asking' && <p className="text-sm font-bold text-violet-100">Finding your state&hellip;</p>}

        {located && (
          <div data-welcome-region-located>
            <p className="rounded-xl border border-gold-500/50 bg-plum-950/50 px-3 py-2 text-sm text-violet-100">
              Your area is set to <strong className="text-gold-200">{located.name}</strong>, and so is your region. Near a state line
              this guess can be wrong, so change it if it is.
            </p>
            <div className="mt-2 flex justify-center">
              <StatePicker />
            </div>
          </div>
        )}

        {manual && phase.step !== 'asking' && (
          <div data-welcome-region-manual className="flex flex-col items-center gap-2">
            {locationOn && phase.step === 'manual' && (
              <p data-welcome-region-fallback className="text-sm text-violet-100">{MANUAL_INTRO[phase.why]}</p>
            )}
            <StatePicker />
            {locationOn && state && (
              <div className="flex w-full flex-col gap-2 text-left">
                {places.length > 0 && (
                  <label className="text-xs font-bold text-violet-200">
                    Nearest city (optional)
                    <select
                      value={city}
                      onChange={(event) => {
                        setCity(event.target.value);
                        setSavedManual(false);
                      }}
                      className="mt-1 block min-h-11 w-full rounded-lg border border-violet-500/60 bg-plum-900/70 px-2 text-base font-semibold text-violet-50"
                    >
                      <option value="">Not listed or skip</option>
                      {places.map((place) => (
                        <option key={`${place.name}`} value={place.name}>
                          {place.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="text-xs font-bold text-violet-200">
                  Your town (optional, shown only to you)
                  <input
                    type="text"
                    value={town}
                    maxLength={60}
                    autoComplete="off"
                    onChange={(event) => {
                      setTown(event.target.value);
                      setSavedManual(false);
                    }}
                    className="mt-1 block min-h-11 w-full rounded-lg border border-violet-500/60 bg-plum-900/70 px-2 text-base font-semibold text-violet-50"
                  />
                </label>
                <button
                  type="button"
                  onClick={saveArea}
                  className="arcade-key mx-auto inline-flex min-h-12 w-full items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
                >
                  Save my area
                </button>
                {savedManual && (
                  <p data-welcome-region-saved className="text-center text-sm font-bold text-gold-200">
                    Saved: {town || city || stateName}
                    {(town || city) && stateName ? `, ${stateName}` : ''}.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        {area && phase.step === 'idle' && locationOn && (
          <p className="mt-2 text-xs text-violet-200">Saved area: {stateByCode(area.state)?.name}.</p>
        )}
      </div>
      <p className="mx-auto mt-2 max-w-[19rem] text-xs text-violet-300">You can skip this. Nothing here is required.</p>
    </>
  );
}
