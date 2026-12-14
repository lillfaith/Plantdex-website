/**
 * THE ONE ROUNDING RULE FOR EVERY POSITION PLANTDEX HOLDS OR SENDS.
 *
 * ONE DECIMAL OF A DEGREE IS ABOUT 11 KM. That is the coarsest grid that still names the right weather
 * station and a plausible neighbourhood, and the finest anything in Plantdex may keep, store, send or
 * ask an upstream service about. Nothing precise exists past this function: the geolocation module
 * rounds before it returns, the home-area store rounds again before it writes, the weather and
 * identification calls round again before they leave the device, and both edge functions round once
 * more on arrival. `coarse-point.test.ts` sweeps all of them.
 *
 * `supabase/functions/_shared/coarse-point.ts` is a byte-for-byte copy (the edge runtime cannot import
 * from `src`), and a test fails if the two drift. No imports, no Deno or DOM API, so both can load it.
 */

export interface CoarsePoint {
  readonly lat: number;
  readonly lon: number;
}

/** One decimal place, with no floating-point tail and never a negative zero. */
export function roundCoarse(value: number): number {
  const rounded = Number((Math.round(value * 10) / 10).toFixed(1));
  return rounded === 0 ? 0 : rounded;
}

/** Is this number already on the 0.1 degree grid? */
export function isCoarse(value: number): boolean {
  return Number.isFinite(value) && roundCoarse(value) === value;
}

/**
 * A valid position, rounded; or null for anything that is not one (NaN, infinity, out of range, not a number).
 * The ONLY way a latitude and longitude become a `CoarsePoint`.
 */
export function coarsePoint(lat: unknown, lon: unknown): CoarsePoint | null {
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat: roundCoarse(lat), lon: roundCoarse(lon) };
}

/** The same, from the text of a form field. Empty, padded or malformed text is null rather than 0. */
export function coarsePointFromText(lat: unknown, lon: unknown): CoarsePoint | null {
  const number = (value: unknown) =>
    typeof value === 'string' && /^-?\d{1,3}(\.\d{1,6})?$/.test(value.trim()) ? Number(value.trim()) : Number.NaN;
  return coarsePoint(number(lat), number(lon));
}

/** The text a network call carries: always exactly one decimal. */
export function coarseText(value: number): string {
  return roundCoarse(value).toFixed(1);
}
