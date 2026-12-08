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

/** Per-herb counts over only the sightings whose date may count. */
export function countCountableSightings(
  rows: ReadonlyArray<{ herbId: unknown; date: unknown }>,
  now: Date = new Date(),
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    if (typeof row.herbId !== 'string' || !isCountableSightingDate(row.date, now)) continue;
    counts[row.herbId] = (counts[row.herbId] ?? 0) + 1;
  }
  return counts;
}
