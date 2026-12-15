'use client';

import { useCallback, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { isAccountsConfigured } from '@/lib/supabase-client';

/**
 * "Your progress is on this device."
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * THE PROBLEM THIS SOLVES, AND THE ONE IT MUST NOT CREATE
 *
 * Signed out, everything works and nothing is stored anywhere but the browser — which is a
 * genuinely good default, and also a quiet trap: the app feels as durable as any account-
 * backed product right up until somebody clears their site data and finds a collection they
 * spent a season building is gone. Nobody warned them, because nothing ever looked
 * temporary.
 *
 * The failure mode of fixing that is worse than the bug: a signup wall, a modal on arrival,
 * a banner that returns every session. So the rules here are deliberate constraints, not
 * decoration:
 *
 *   • NEVER ON ARRIVAL. It appears only once a player has something worth losing.
 *   • NEVER BLOCKING. Inline in the page flow, never a modal, never over content.
 *   • DISMISSIBLE FOR GOOD. Dismissal is remembered; it does not come back next week.
 *   • NEVER A WALL. Everything stays usable signed out, before and after dismissal.
 *   • HONEST. It says where the data is, not that the player is doing something wrong.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const DISMISSED_KEY = 'plantdex.local-progress-notice-dismissed.v1';

/**
 * How much progress counts as "worth protecting".
 *
 * Three discoveries rather than one: a single find is a person trying the app out, and
 * asking them to make an account at that moment is the wall this is trying not to be. By the
 * third they have chosen to keep going.
 */
const DISCOVERIES_BEFORE_NUDGE = 3;

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === 'true';
  } catch {
    // Storage blocked. Say nothing rather than nag on every render — and if storage is
    // blocked there is no local progress to protect in the first place.
    return true;
  }
}

/*
 * Read through `useSyncExternalStore` rather than an effect, matching `useRevealed` in
 * reveals.ts. The static HTML is shared by every visitor, so the server snapshot must be
 * "dismissed" — that way the notice is absent from the markup and can only ever appear
 * after hydration, and there is no synchronous setState in an effect to cascade a render.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function LocalProgressNotice({ slim = false }: { slim?: boolean } = {}) {
  const { user, ready: authReady } = useAuth();
  const { state, ready } = useHerbdex();

  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true);

  const onDismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, 'true');
    } catch {
      // Dismissal not remembered across reloads. Hiding it now is still the right response,
      // and the listeners below still fire, so it disappears immediately either way.
    }
    for (const listener of listeners) listener();
  }, []);

  if (!ready || !authReady || dismissed) return null;
  // Signed in, there is nothing to warn about — progress is already synced.
  if (user) return null;
  // No Supabase configured on this deployment: an account is not on offer, so the notice
  // would be asking for something that cannot be done.
  if (!isAccountsConfigured()) return null;

  const discoveries = Object.keys(state.discoveries).length;
  if (discoveries < DISCOVERIES_BEFORE_NUDGE) return null;

  if (slim) {
    return (
      <aside aria-labelledby="local-progress-heading" data-local-notice="slim" className="mt-1 flex items-center gap-2 text-[0.8rem] leading-tight text-violet-300">
        <h2 id="local-progress-heading" className="sr-only">
          Saved on this device
        </h2>
        <span>Saved on this device</span>
        <span aria-hidden="true">&middot;</span>
        <Link href="/account" className="tap-44 inline-flex items-center text-[0.8rem] font-bold text-gold-300 underline underline-offset-2">
          Create account
        </Link>
        <span className="sr-only">An account keeps your finds safe.</span>
        <button type="button" onClick={onDismiss} aria-label="Dismiss this notice" className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center text-base text-violet-300 hover:text-gold-400">
          <span aria-hidden="true">&times;</span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-labelledby="local-progress-heading"
      className="panel relative mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-0 px-3 py-2"
    >
      <h2 id="local-progress-heading" className="sr-only">
        Saved on this device
      </h2>
      <p className="min-w-0 flex-[1_1_8.5rem] text-[0.78rem] leading-tight text-violet-100">
        Saved on this device only. An account keeps your finds safe.
      </p>
      <div className="flex shrink-0 items-center gap-1">
        <Link
          href="/account"
          className="tap-44 inline-flex min-h-9 items-center rounded-full bg-gold-500 px-3 text-[0.8rem] font-bold text-violet-deep hover:bg-gold-400"
        >
          Create account
        </Link>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-11 items-center px-1.5 text-[0.8rem] font-semibold text-violet-300 hover:text-gold-400"
        >
          Not now
        </button>
      </div>
    </aside>
  );
}
