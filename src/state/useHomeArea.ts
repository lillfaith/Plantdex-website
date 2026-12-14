'use client';

import { useHomeAreaForScope } from '@/lib/home-area';
import { useRegionScope } from '@/lib/region-scope';

/**
 * THE HOME AREA OF WHOEVER IS USING THE APP (signed-in account, or this device when signed out).
 *
 *   const { area, ready, saveManual, clear } = useHomeArea();
 *   area: { source: 'device' | 'manual', state, town?, lat?, lon?, savedAt } | null   (lat/lon at most 0.1 degree)
 *
 * For non-React code use `readHomeArea(scope)` and `sharedPoint(scope)` from `@/lib/home-area`.
 */
export function useHomeArea() {
  return useHomeAreaForScope(useRegionScope());
}
