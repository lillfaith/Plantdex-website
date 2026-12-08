/**
 * HAPTICS: native iOS wrapper only, one light impact, and a no-op everywhere else.
 *
 * There is no web haptics API on iOS Safari, and the Vibration API is not used: on the web every call
 * here does nothing. Inside the Capacitor wrapper (`NEXT_PUBLIC_NATIVE_WRAPPER=on`, native platform)
 * the call is a LIGHT impact through `@capacitor/haptics`. Nothing here fires on an error or a refusal
 * (callers only invoke it for a real earned moment), nothing repeats, and `prefers-reduced-motion`
 * silences it. It can never throw: a decorative buzz may not break the dialog it decorates.
 */
import { nativeLightImpact, preloadNativeHaptics } from './native-wrapper/native-haptics';

/** Kept so call sites need no change; every kind is the same light impact. */
export type HapticKind = 'tap' | 'success' | 'capture' | 'match';

export type HapticChannel = 'native' | 'none';

export interface HapticScope {
  /** Fires one light impact, when a native shell provides it. */
  readonly nativeImpact?: (() => unknown) | null;
  readonly reducedMotion?: boolean;
}

// Build-time literal: dropped from the web export.
if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER === 'on') void preloadNativeHaptics();

export function detectChannel(scope: HapticScope): HapticChannel {
  if (scope.reducedMotion) return 'none';
  return typeof scope.nativeImpact === 'function' ? 'native' : 'none';
}

function currentScope(): HapticScope {
  if (typeof window === 'undefined') return {};
  let reducedMotion = false;
  try {
    reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    reducedMotion = false;
  }
  return { nativeImpact: nativeLightImpact(), reducedMotion };
}

/** Returns the channel that handled it, which makes the no-op path observable in a test. */
export function haptic(_kind: HapticKind, scope: HapticScope = currentScope()): HapticChannel {
  const channel = detectChannel(scope);
  if (channel !== 'native') return channel;
  try {
    const result = (scope.nativeImpact as () => unknown)();
    if (result && typeof (result as Promise<unknown>).catch === 'function') void (result as Promise<unknown>).catch(() => undefined);
    return 'native';
  } catch {
    return 'none';
  }
}
