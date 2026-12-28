'use client';

import { useEffect, useRef, useState } from 'react';
import { PointedKey } from './PointedKey';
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
 * picker and says Plantdex reads no location. With it on, the page OPENS WITH A CHOICE: "Set up automatically
 * (recommended)" is the one key, and "Choose my area myself" is a plain text link beneath it.
 *
 * THE ORDER IS THE POINT. Nothing asks the phone for anything until the player taps the automatic key: that tap is what
 * calls the geolocation API, so the system's own location alert appears right here, in context, and never on mount. The
 * manual link opens the state picker with no alert at all. A denial, a timeout, an unavailable reading, an unsupported
 * platform and a place outside the covered states all open the manual picker by themselves, so the automatic path is never a
 * dead end, and nothing here can block the shell's Next button: a state alone is enough, and so is nothing.
 *
 * THE COPY recommends it without pressure: one sentence on what is kept and that it is never sold, and a short list of
 * what it is for. Local weather is named ONLY when this build really shows Garden weather (`NEXT_PUBLIC_GARDEN_WEATHER`);
 * better identification is not named at all, because the area is not sent to the identifier unless the owner turns that on
 * (`id-location-hint.ts`).
 *
 * WHAT IS KEPT. A home area (`home-area.ts`): the state, and a point rounded to 0.1 degree (about 11 km) when there
 * is one. The raw reading never reaches this file: `askForCoarseState` already returns it rounded. The state is also
 * selected as the region, through the same store the profile's state row uses.
 *
 * THE BUILD FLAGS ARE READ INLINE IN THE `if`, not through a constant, so the bundler can evaluate them and drop the
 * dynamic import (and with it the only geolocation code) from a build with the flag off.
 */

type ManualWhy = 'chosen' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'outside';

type Phase =
  | { readonly step: 'choose' }
  | { readonly step: 'asking' }
  | { readonly step: 'located'; readonly code: string }
  | { readonly step: 'manual'; readonly why: ManualWhy };

const MANUAL_INTRO: Record<ManualWhy, string | null> = {
  // The player chose this path themselves: the picker needs no apology.
  chosen: null,
  denied: 'No problem, location stays off. Choose your state instead, and a nearby city if you like.',
  unavailable: 'Your phone could not work out where it is just now. Choose your state instead.',
  timeout: 'That took too long. Choose your state instead.',
  unsupported: 'Location is not available here. Choose your state instead.',
  outside: 'You do not seem to be in a state Plantdex covers yet. Choose one instead.',
};

export async function readCoarseState(): Promise<CoarseStateResult> {
  if (process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on') {
    const mod = await import('@/lib/welcome-location');
    return mod.askForCoarseState();
  }
  return { kind: 'unsupported' };
}

/** What an area is for, in this build. The weather line is present only when the Garden really shows weather. */
function usesFor(gardenWeather: boolean): readonly string[] {
  return [
    ...(gardenWeather ? ['Local weather in your Garden.'] : []),
    '“While You Were Away” notes for your area.',
    'Your region picked for you.',
  ];
}

/** `embedded` is the same page without its welcome headings, for the profile's Location row (so location can be set up after the welcome has been seen or skipped). */
function RegionBody({ embedded, onNext }: { embedded: boolean; onNext?: () => void }) {
  const scope = useRegionScope();
  const { selection, ready } = useRegionSelection(scope);
  const { area } = useHomeArea();
  const [phase, setPhase] = useState<Phase>({ step: 'choose' });
  const [places, setPlaces] = useState<readonly Place[]>([]);
  const [city, setCity] = useState('');
  const [town, setTown] = useState('');
  const [savedManual, setSavedManual] = useState(false);
  const asking = useRef(false);
  const locationOn = process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on';
  const gardenWeather = process.env.NEXT_PUBLIC_GARDEN_WEATHER === 'on';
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

  async function setUpAutomatically() {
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

  // Once the area is saved the welcome moves on by itself (the next page confirms the state), so a player taps once and is carried forward.
  const locatedStep = phase.step === 'located';
  useEffect(() => {
    if (!locatedStep || embedded || !onNext) return;
    const timer = setTimeout(onNext, 900);
    return () => clearTimeout(timer);
  }, [locatedStep, embedded, onNext]);

  const located = phase.step === 'located' ? stateByCode(phase.code) : null;
  const stateName = state ? stateChipLabel(selection) : null;

  return (
    <>
      {!embedded && (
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
        </>
      )}

      <div data-welcome-region className="welcome-prop mx-auto mt-3 w-full max-w-[19rem] px-4 py-3 text-left text-sm leading-relaxed text-violet-100">
        {locationOn ? (
          <>
            <p data-welcome-recommended className="inline-block rounded-full border border-gold-500/60 bg-plum-900/70 px-2.5 py-0.5 text-[0.72rem] font-bold tracking-[0.08em] text-gold-200 uppercase">
              Recommended
            </p>
            <p className="mt-1.5 font-bold text-violet-50">We recommend this for a better experience:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {usesFor(gardenWeather).map((use) => (
                <li key={use}>{use}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-violet-200">Only an approximate area is kept, and your location data is never sold.</p>
          </>
        ) : (
          <p>
            Plants differ from state to state, so Plantdex shows the ones recorded in yours first. You choose it.
            Plantdex does not read your location. Change it any time in your profile.
          </p>
        )}
      </div>

      <div className="mx-auto mt-3 w-full max-w-[19rem]" aria-live="polite">
        {locationOn && phase.step === 'choose' && (
          <>
            <PointedKey onClick={() => void setUpAutomatically()}>Set up automatically (recommended)</PointedKey>
            <button
              type="button"
              onClick={() => setPhase({ step: 'manual', why: 'chosen' })}
              className="tap-44 mt-1 inline-flex w-full items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
            >
              Choose my area myself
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
            {locationOn && phase.step === 'manual' && MANUAL_INTRO[phase.why] && (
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
        {area && phase.step === 'choose' && locationOn && (
          <p className="mt-2 text-xs text-violet-200">Saved area: {stateByCode(area.state)?.name}.</p>
        )}
      </div>
    </>
  );
}

/** The welcome scene. */
export function WelcomeRegion({ onNext }: { onNext?: () => void } = {}) {
  return <RegionBody embedded={false} onNext={onNext} />;
}

/** The same page inside the profile's Location row, without the welcome headings. */
export function EmbeddedLocationSetup() {
  return <RegionBody embedded />;
}
