/**
 * WHICH TRAILS THE PLAYER HAS STARTED. A trail starts only from its own Start button; browsing a state never starts one.
 *
 * Stored as a list of trail ids. Progress is NOT stored here: it is derived from discoveries, exactly as before. This only records that
 * the player pressed Start, so a player who has been browsing Georgia has a state selected and no trail.
 *
 * LEGACY. Until now, choosing Georgia in the old region picker WAS how a trail started, and that choice sits in the legacy region key.
 * Anyone who started that way keeps their trail: the legacy `us-ga` counts as started on read. Nothing is rewritten, so nothing is lost.
 */
export const TRAIL_START_KEY = 'plantdex.trail-start.v1';
const KNOWN_TRAILS: readonly string[] = ['us-ga'];

export function parseStarted(raw: string | null): readonly string[] {
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((id): id is string => typeof id === 'string' && KNOWN_TRAILS.includes(id));
  } catch {
    return [];
  }
}

/** Stored starts plus the legacy Georgia choice, de-duplicated. */
export function startedTrails(raw: string | null, legacyRegionId: string | null): readonly string[] {
  const ids = new Set(parseStarted(raw));
  if (legacyRegionId === 'us-ga') ids.add('us-ga');
  return [...ids];
}

export function withStarted(raw: string | null, trailId: string): string {
  const ids = new Set(parseStarted(raw));
  if (KNOWN_TRAILS.includes(trailId)) ids.add(trailId);
  return JSON.stringify([...ids]);
}
