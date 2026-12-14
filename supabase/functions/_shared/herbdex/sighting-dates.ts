/**
 * WHICH SIGHTINGS MAY COUNT TOWARD MASTERY AND RESEARCH, BY DATE.
 *
 * A sighting says "I saw this plant on <date>". A date in the future cannot be true, so a row carrying
 * one must never be what masters a card. The journal form already sets `max=today`, but that is a hint
 * to a browser: a hand-edited localStorage value or a direct insert through the Supabase API (RLS only
 * checks ownership) carries any date at all. So the rule lives here, in a PURE module that the client
 * and `supabase/functions/herbdex-action` both import (copied by `npm run sync:edge-shared`) and the
 * server — the authority — applies it to the rows it reads itself.
 *
 * TOLERANCE: one calendar day past the UTC date. Somebody at UTC+14 logging "today" holds a local date
 * that is already tomorrow in UTC, and refusing a true sighting is worse than admitting one a day early.
 *
 * It only decides what COUNTS. Mastery already recorded is never revoked (see `reconcileMastery`), and
 * the row itself is left alone: it stays in the journal and starts counting once its date arrives.
 * No imports, so the Deno copy needs no rewriting.
 */
const DAY_MS = 86_400_000;

/** Latest ISO date (YYYY-MM-DD) a sighting may carry and still count, at `now`. */
export function latestCountableDate(now: Date): string {
  return utcDay(new Date(now.getTime() + DAY_MS));
}

/** The UTC calendar day, written with getUTC* on purpose: this is the one shared server/client window, not a player's local day. */
function utcDay(d: Date): string {
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(d.getUTCFullYear(), 4)}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

/** A well-formed ISO date that is not in the future. Malformed dates never count. */
export function isCountableSightingDate(date: unknown, now: Date): boolean {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || utcDay(parsed) !== date) return false;
  return date <= latestCountableDate(now);
}

/**
 * A JOURNAL NOTE SAVED FROM A SCAN THAT WAS NOT AN IN-APP CAMERA OBSERVATION (a library photo, or a scan with the
 * camera pilot off) is a note and nothing more: it must never be what masters a card.
 *
 * WHERE THE MARK LIVES. `sightings` has no channel column, and adding one is a migration the owner has not asked
 * for. The one free-text column that describes how a row was produced is `identification_provider`, which nothing
 * else reads for any decision, so the mark is a reserved suffix on it (`plantnet+lookup`). It round-trips through the
 * existing insert, the export and the import with no schema change, and `countCountableSightings` below is the
 * single place every client count AND `herbdex-action` (which re-derives mastery from the rows) reads it. Replace it
 * with a real column when the owner approves a migration; `isLookupOnly` is the only reader to change.
 */
export const LOOKUP_ONLY_SUFFIX = '+lookup';

/** `provider` tagged as a lookup-only note. Idempotent. */
export function markLookupOnly(provider: string | undefined): string {
  const base = (provider ?? 'unknown').trim() || 'unknown';
  return base.endsWith(LOOKUP_ONLY_SUFFIX) ? base : `${base}${LOOKUP_ONLY_SUFFIX}`;
}

/** Whether a row was saved as a lookup-only note and so may not count toward mastery or research. */
export function isLookupOnly(identificationProvider: unknown): boolean {
  return typeof identificationProvider === 'string' && identificationProvider.endsWith(LOOKUP_ONLY_SUFFIX);
}

/** Per-herb counts over only the sightings whose date may count (and that are not lookup-only notes). */
export function countCountableSightings(
  rows: ReadonlyArray<{ herbId: unknown; date: unknown; identificationProvider?: unknown }>,
  now: Date = new Date(),
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    if (typeof row.herbId !== 'string' || !isCountableSightingDate(row.date, now)) continue;
    if (isLookupOnly(row.identificationProvider)) continue;
    counts[row.herbId] = (counts[row.herbId] ?? 0) + 1;
  }
  return counts;
}
