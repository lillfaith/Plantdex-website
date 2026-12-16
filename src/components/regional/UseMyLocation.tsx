'use client';

import { useRef, useState } from 'react';
import { track } from '@/lib/analytics';
import { applyLocationResult } from '@/lib/home-area';
import { useRegionScope } from '@/lib/region-scope';
import { readCoarseState } from '@/components/start/WelcomeRegion';

/**
 * "USE MY LOCATION": the one-tap way to set a state from where "Look for These" and "Noteworthy Plants" ask for one.
 *
 * Silent set-up (`HomeAreaRefresh`) only runs when the phone already reports location as allowed, and a phone that has never been asked, or that does not
 * report the permission to the web view, never gets there. This button is the tap that asks: it runs the SAME coarse read as the welcome page's "Set up
 * automatically" (rounded to about 11 km, never stored raw) and saves the result as the home area, which also selects the state. The phone's own alert appears
 * only from this tap. Off unless `NEXT_PUBLIC_WELCOME_LOCATION` is on, like every other location control, and a failure says why and leaves the state picker beside it.
 */
const WHY: Record<string, string> = {
  denied: 'Location is off for Plantdex. Turn it on in Settings, or choose your state below.',
  unavailable: 'Your phone could not work out where it is just now. Choose your state below.',
  timeout: 'That took too long. Choose your state below.',
  unsupported: 'Location is not available here. Choose your state below.',
  outside: 'You do not seem to be in a state Plantdex covers yet. Choose one below.',
};

export function UseMyLocation({ className = '' }: { className?: string }) {
  const scope = useRegionScope();
  const [phase, setPhase] = useState<'idle' | 'asking' | 'failed'>('idle');
  const [why, setWhy] = useState<string | null>(null);
  const asking = useRef(false);
  if (process.env.NEXT_PUBLIC_WELCOME_LOCATION !== 'on') return null;

  async function run() {
    if (asking.current) return;
    asking.current = true;
    setPhase('asking');
    const result = await readCoarseState();
    asking.current = false;
    if (result.kind === 'state' && applyLocationResult(scope, result, Date.now()) === 'saved') {
      track('region_selected');
      setPhase('idle'); // the state is now selected: the section re-renders on it
      return;
    }
    setWhy(WHY[result.kind === 'state' ? 'unavailable' : result.kind] ?? WHY.unavailable!);
    setPhase('failed');
  }

  return (
    <div className={className} data-use-my-location>
      <button
        type="button"
        onClick={() => void run()}
        disabled={phase === 'asking'}
        className="tap-44 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-gold-500/70 px-4 text-sm font-bold text-gold-300 hover:border-gold-400 disabled:opacity-70"
      >
        {phase === 'asking' ? 'Finding your state\u2026' : 'Use my location'}
      </button>
      {phase === 'failed' && why && (
        <p role="status" data-use-my-location-why className="mt-1.5 text-xs leading-relaxed text-violet-200">
          {why}
        </p>
      )}
    </div>
  );
}
