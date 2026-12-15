/**
 * Card of the Day season weighting: the TypeScript reference model of `cotd_weight()` in
 * migration 0030. The server owns the pick; this exists so the rule is testable and readable, and
 * `cotd-season.test.ts` keeps it equal to the SQL. The client never computes a pick.
 */
export const COTD_SLOTS = [
  'early-spring', 'mid-spring', 'late-spring',
  'early-summer', 'mid-summer', 'late-summer',
  'early-autumn', 'mid-autumn', 'late-autumn',
  'early-winter', 'late-winter',
] as const;
export type CotdSlot = (typeof COTD_SLOTS)[number];

/** Slot centre on a 12-month wheel (January 1 = 0). */
export const SLOT_POS: Record<CotdSlot, number> = {
  'early-spring': 2.5, 'mid-spring': 3.5, 'late-spring': 4.5,
  'early-summer': 5.5, 'mid-summer': 6.5, 'late-summer': 7.5,
  'early-autumn': 8.5, 'mid-autumn': 9.5, 'late-autumn': 10.5,
  'early-winter': 11.5, 'late-winter': 1.5,
};

/** Position of a UTC calendar date on the wheel. */
export function wheelPosition(isoDay: string): number {
  const [y = 0, m = 1, d = 1] = isoDay.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return m - 1 + (d - 1) / days;
}

export function cotdWeight(slot: CotdSlot | null, pos: number): number {
  if (!slot) return 1;
  const raw = Math.abs(SLOT_POS[slot] - pos);
  const dist = Math.min(raw, 12 - raw);
  if (dist <= 0.75) return 6;
  if (dist <= 1.75) return 4;
  if (dist <= 2.75) return 2;
  if (dist <= 3.75) return 0.5;
  return 0.05;
}

/** A card's weight in the draw: its slot's weight shared out among the slot's cards. */
export function cardWeights(slotOf: Record<string, CotdSlot>, ids: string[], pos: number): Record<string, number> {
  const size: Record<string, number> = {};
  for (const id of ids) {
    const slot = slotOf[id];
    if (slot) size[slot] = (size[slot] ?? 0) + 1;
  }
  return Object.fromEntries(
    ids.map((id) => {
      const slot = slotOf[id] ?? null;
      return [id, cotdWeight(slot, pos) / (slot ? (size[slot] ?? 1) : 1)];
    }),
  );
}
