import { markHidden, markReturn, type KV } from './store';

/**
 * RECORDS WHEN THE APP WAS LAST ACTIVE, SO A RETURN CAN BE TOLD FROM A GLANCE.
 *
 * `visibilitychange` (hidden) and `pagehide` stamp the time; becoming visible again closes the gap.
 * iOS fires `visibilitychange` to hidden when the app is backgrounded, which is the last thing the
 * page sees before a force-quit, so the stamp is normally there. Whether that holds on a physical
 * iPhone is marked PENDING until it has been tested there.
 *
 * This module only records. It never touches the feed snapshot, which is what keeps a quick
 * background-and-return from changing what is on screen.
 */
export function attachAwayTracking(kv: KV, scope: string, now: () => number, onReturn: () => void): () => void {
  // A cold start is a return: close whatever gap the last session left open.
  markReturn(kv, scope, now());
  const hidden = () => markHidden(kv, scope, now());
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') hidden();
    else {
      markReturn(kv, scope, now());
      onReturn();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', hidden);
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', hidden);
  };
}
