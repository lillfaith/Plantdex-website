import { useSyncExternalStore } from 'react';
import { ANONYMOUS_SCOPE } from './unlocked-field-cards';

/**
 * ONE-TIME HINTS, SHOWN AT FIRST USE OF A PAGE INSTEAD OF IN A MANDATORY TOUR.
 *
 * The welcome used to carry six scenes of tips before a new player had touched anything. The
 * tips now live where they are about: a short line on the page, once. The only stored fact is
 * "this scope has dismissed this hint". It awards nothing and touches no collection record.
 *
 * SCOPED BY ACCOUNT, because this repo has shipped a globally-keyed flag three times: one
 * person dismissing a hint must not hide it from the next account on a shared device. The key
 * starts with `plantdex.`, so account deletion's prefix sweep takes every scope.
 */
export const HINT_IDS = ['collection', 'garden', 'scan'] as const;
export type HintId = (typeof HINT_IDS)[number];

export const HINT_STORAGE_KEY = 'plantdex.hint.v1';

export const HINT_COPY: Record<HintId, { title: string; body: string }> = {
  collection: {
    title: 'Your collection',
    body: 'Cards you have found are in colour. The grey ones are waiting for you outdoors.',
  },
  garden: {
    title: 'Your garden',
    body: 'Each plant grows as you learn and master its card. There is nothing to water.',
  },
  scan: {
    title: 'Scanning',
    body: 'Point the in-app camera at one plant. A card is saved only once you record a sighting from a match you checked.',
  },
};

function key(scope: string, id: HintId): string {
  return `${HINT_STORAGE_KEY}:${scope}:${id}`;
}

const listeners = new Set<() => void>();
const memory = new Set<string>();

export function hintDismissed(scope: string, id: HintId): boolean {
  const k = key(scope, id);
  if (memory.has(k)) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(k) === 'seen';
  } catch {
    return false;
  }
}

/** Idempotent. A blocked store still silences the hint for this session. */
export function dismissHint(scope: string, id: HintId): void {
  const k = key(scope, id);
  memory.add(k);
  try {
    window.localStorage.setItem(k, 'seen');
  } catch {
    /* in-memory flag still holds for this session */
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Server render says "dismissed", so a hint never exists in static HTML and then vanishes. */
export function useHintDismissed(scope: string = ANONYMOUS_SCOPE, id: HintId): boolean {
  return useSyncExternalStore(
    subscribe,
    () => hintDismissed(scope, id),
    () => true,
  );
}

/** Test seam. */
export function resetHintMemory(): void {
  memory.clear();
}
