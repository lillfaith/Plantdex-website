/**
 * Native haptics binding for the iOS wrapper. TEST ONLY, flag-gated, inert on the web.
 *
 * The `if` below is a build-time literal: with `NEXT_PUBLIC_NATIVE_WRAPPER` unset the body and both
 * package imports are removed from the static export. Outside a native shell `isNativePlatform()` is
 * false and the handle stays null. Light impact is the ONLY style ever exposed.
 */
let impact: (() => Promise<void>) | null = null;

/** A function that fires one light impact, or null on the web / before the plugin has loaded. */
export function nativeLightImpact(): (() => Promise<void>) | null {
  return impact;
}

export async function preloadNativeHaptics(): Promise<void> {
  if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on') return;
  try {
    const [{ Capacitor }, { Haptics, ImpactStyle }] = await Promise.all([
      import('@capacitor/core'),
      import('@capacitor/haptics'),
    ]);
    if (Capacitor.isNativePlatform()) impact = () => Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    impact = null;
  }
}
