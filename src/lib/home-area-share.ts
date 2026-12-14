import { supabase } from './supabase-client';
import { sharedPoint } from './home-area';
import type { CoarsePoint } from './coarse-point';
import { ANONYMOUS_SCOPE } from './region-store';

/**
 * The coarse point the identification request may carry as a hint, for whoever is signed in right now (or this device when signed out).
 * Null whenever there is no saved home area or it holds no coordinate, which is the whole of the consent rule: removing the area in the
 * profile removes the hint. Reads this device's storage and the local session only; nothing here makes a request.
 */
export async function shareablePoint(): Promise<CoarsePoint | null> {
  let scope = ANONYMOUS_SCOPE;
  try {
    const { data } = (await supabase?.auth.getSession()) ?? { data: null };
    scope = data?.session?.user.id ?? ANONYMOUS_SCOPE;
  } catch {
    scope = ANONYMOUS_SCOPE;
  }
  return sharedPoint(scope);
}
