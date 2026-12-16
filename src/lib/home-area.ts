'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { coarsePoint, type CoarsePoint } from './coarse-point';
import { ANONYMOUS_SCOPE } from './region-store';
import { writeSelection } from './region-selection-store';
import { selectionForState } from './state-selection';
import { stateByCode } from './species-regions';
import type { CoarseStateResult } from './welcome-location';

/**
 * THE PLAYER'S HOME AREA: where Plantdex may assume they are, kept on THIS DEVICE and nowhere else.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ONE RECORD PER ACCOUNT SCOPE (the signed-in user, or `device` when signed out), under the `plantdex.` prefix
 * so account deletion's sweep takes every scope, exactly like `region-selection-store.ts`.
 *
 *   { source: 'device' | 'manual', state, town?, lat?, lon?, savedAt }
 *
 *   - `device`  the state and point came from a one-time coarse location reading the player allowed.
 *   - `manual`  the player chose the state (and optionally a nearby city or a typed town label) themselves.
 *
 * COORDINATES ARE COARSE OR ABSENT. `lat`/`lon` hold at most ONE decimal of a degree (about 11 km). Every writer
 * rounds through `coarsePoint` BEFORE the value is stored, and `parse` rounds again, so a record written by any
 * other code (or an older build) cannot hold more. The raw reading is never kept: the geolocation module returns it
 * already rounded and nothing here accepts a finer one. A typed `town` is a display label with no coordinate.
 *
 * WHAT THIS STORE DOES NOT DO. It sends nothing anywhere. What leaves the device, and when, is decided by the two
 * callers that read it (`sharedPoint`): the weather feed request and the identification hint. Both send only this
 * already-rounded point, and only while a record exists, so "Remove saved location" in the profile stops both.
 *
 * REGION FOLLOWS A DEVICE AREA, AND A PLAYER'S OWN CHOICE ALWAYS WINS. Saving a `device` area selects its state in the
 * region store. If the player later picks a different state themselves, `noteManualRegion` flips the record to
 * `manual` (and drops the coordinates, which no longer describe where they said they are) — after which no
 * re-detection may overwrite it. Re-detection only ever touches a record whose source is `device`.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export type HomeAreaSource = 'device' | 'manual';

export interface HomeArea {
  readonly source: HomeAreaSource;
  /** A state code the region picker offers. */
  readonly state: string;
  /** A display label only. */
  readonly town?: string;
  /** Coarse: at most one decimal. Present together or not at all. */
  readonly lat?: number;
  readonly lon?: number;
  /** Epoch milliseconds the record was last written. */
  readonly savedAt: number;
}

export const HOME_AREA_KEY = 'plantdex.home-area.v1';
const key = (scope: string) => `${HOME_AREA_KEY}:${scope}`;
const MAX_TOWN = 60;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(HOME_AREA_KEY)) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** A town label: trimmed, control characters and angle brackets removed, bounded. Empty becomes undefined. */
export function cleanTown(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_TOWN);
  return text.length > 0 ? text : undefined;
}

/** Validate a stored value. Anything off is dropped, never repaired into something the player did not choose. */
export function parseHomeArea(raw: unknown): HomeArea | null {
  const v = raw as Record<string, unknown> | null;
  if (!v || typeof v !== 'object') return null;
  if (v.source !== 'device' && v.source !== 'manual') return null;
  if (typeof v.state !== 'string' || !stateByCode(v.state)) return null;
  if (typeof v.savedAt !== 'number' || !Number.isFinite(v.savedAt)) return null;
  const point = coarsePoint(v.lat, v.lon);
  const town = cleanTown(v.town);
  return {
    source: v.source,
    state: v.state,
    ...(town ? { town } : {}),
    ...(point ? { lat: point.lat, lon: point.lon } : {}),
    savedAt: v.savedAt,
  };
}

function readRaw(scope: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key(scope));
  } catch {
    return null;
  }
}

/** The stored area for a scope, or null. Never throws. */
export function readHomeArea(scope: string = ANONYMOUS_SCOPE): HomeArea | null {
  const raw = readRaw(scope);
  if (raw === null) return null;
  try {
    return parseHomeArea(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * "I do not want a place assumed for me": set when the saved area is removed (the profile's Remove, or choosing All states), cleared by any save.
 * It is what stops the silent set-up below from putting a location back after somebody took it off.
 */
export const HOME_AREA_OPTOUT_KEY = 'plantdex.home-area-optout.v1';
export function homeAreaOptedOut(scope: string): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(`${HOME_AREA_OPTOUT_KEY}:${scope}`) === '1';
  } catch {
    return false;
  }
}
function setOptOut(scope: string, on: boolean): void {
  try {
    if (on) window.localStorage.setItem(`${HOME_AREA_OPTOUT_KEY}:${scope}`, '1');
    else window.localStorage.removeItem(`${HOME_AREA_OPTOUT_KEY}:${scope}`);
  } catch {
    /* worst case a removed area is offered again on the next launch's silent set-up, which still never prompts */
  }
}

function write(scope: string, area: HomeArea): void {
  if (typeof window === 'undefined') return;
  setOptOut(scope, false);
  try {
    window.localStorage.setItem(key(scope), JSON.stringify(area));
  } catch {
    /* an area that cannot be saved must not break the page that asked */
  }
  emit();
}

export interface AreaInput {
  readonly state: string;
  readonly town?: string;
  /** Any precision in; at most 0.1 degree is stored. */
  readonly point?: { readonly lat: number; readonly lon: number } | null;
}

function build(source: HomeAreaSource, input: AreaInput, now: number): HomeArea | null {
  if (!stateByCode(input.state)) return null;
  const point: CoarsePoint | null = input.point ? coarsePoint(input.point.lat, input.point.lon) : null;
  const town = cleanTown(input.town);
  return { source, state: input.state, ...(town ? { town } : {}), ...(point ? { lat: point.lat, lon: point.lon } : {}), savedAt: now };
}

/**
 * Save an area the phone reported, and select its state as the region. Refused (returns false) when the player
 * already has a `manual` area: a re-detection never overrides a choice. `force` is for the welcome itself, where the
 * player has just chosen Set up automatically and an earlier answer should be replaced.
 */
export function saveDeviceArea(scope: string, input: AreaInput, now: number, force = false): boolean {
  const current = readHomeArea(scope);
  if (current?.source === 'manual' && !force) return false;
  const area = build('device', input, now);
  if (!area) return false;
  write(scope, area);
  writeSelection(scope, selectionForState(area.state));
  return true;
}

/**
 * What the welcome does with the phone's answer. A state is saved as a device area (and selected as the region); EVERY other answer
 * (denied, unavailable, timeout, unsupported, outside) writes nothing at all and returns 'manual', which the page turns into the
 * choose-your-state step. No answer can block anything, and none is ever retried here.
 */
export function applyLocationResult(scope: string, result: CoarseStateResult, now: number): 'saved' | 'manual' {
  if (result.kind !== 'state') return 'manual';
  return saveDeviceArea(scope, { state: result.code, point: result.point }, now, true) ? 'saved' : 'manual';
}

/** Save an area the player chose themselves and select its state. Always allowed: it is the player's word. */
export function saveManualArea(scope: string, input: AreaInput, now: number): boolean {
  const area = build('manual', input, now);
  if (!area) return false;
  write(scope, area);
  writeSelection(scope, selectionForState(area.state));
  return true;
}

/**
 * The player picked a state in the region picker. If that disagrees with a `device` area, the area becomes `manual`
 * on the new state and loses its coordinates; if it agrees, nothing changes. No area, nothing to do.
 */
export function noteManualRegion(scope: string, state: string | null, now: number): void {
  const current = readHomeArea(scope);
  if (!current || current.source !== 'device') return;
  if (state === current.state) return;
  // "All states" says the player does not want a place assumed for them, so the saved area goes entirely.
  if (state && stateByCode(state)) write(scope, { source: 'manual', state, savedAt: now });
  else clearHomeArea(scope);
}

/** Forget the saved area. The region the player chose stays as it is. */
export function clearHomeArea(scope: string): void {
  if (typeof window === 'undefined') return;
  setOptOut(scope, true);
  try {
    window.localStorage.removeItem(key(scope));
  } catch {
    /* nothing to clear */
  }
  emit();
}

/**
 * THE ONLY POINT THAT MAY LEAVE THE DEVICE: the stored coarse point, re-rounded, or null when there is no area or it
 * carries no coordinate (a state-only or typed-town area sends nothing). Callers add nothing to it.
 */
export function sharedPoint(scope: string): CoarsePoint | null {
  const area = readHomeArea(scope);
  return area && area.lat !== undefined && area.lon !== undefined ? coarsePoint(area.lat, area.lon) : null;
}

/** The saved area for a scope. Components call `useHomeArea()` (src/state/useHomeArea.ts), which derives the scope. */
export function useHomeAreaForScope(scope: string): {
  area: HomeArea | null;
  ready: boolean;
  saveManual: (input: AreaInput) => boolean;
  clear: () => void;
} {
  const raw = useSyncExternalStore(subscribe, () => readRaw(scope) ?? '', () => '\u0001server');
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const area = useMemo(() => {
    if (raw === '' || raw === '\u0001server') return null;
    try {
      return parseHomeArea(JSON.parse(raw));
    } catch {
      return null;
    }
  }, [raw]);
  const saveManual = useCallback((input: AreaInput) => saveManualArea(scope, input, Date.now()), [scope]);
  const clear = useCallback(() => clearHomeArea(scope), [scope]);
  return { area, ready, saveManual, clear };
}
