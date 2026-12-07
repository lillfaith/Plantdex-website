import slots from './garden22.json';

/**
 * The approved garden environment (d2-2/c): ONE 130x206 pixel scene with six planting beds.
 * A plant is drawn standing in a bed (feet on the bed's `foot` point) at the approved sprite scale;
 * the scene art itself only draws a few beds as tilled, so any other occupied bed is tilled by CSS.
 * Pure data and arithmetic: no clock, no store, no progression.
 */
export const SCENE_W = slots.size[0] as number;
export const SCENE_H = slots.size[1] as number;
/** Sprite art pixel (CSS px at the 390 reference) over scene art pixel (3 CSS px): 4/3. */
export const SPRITE_PX_PER_SCENE_PX = 0.8 / 390 * 130; // frame px, in scene px: the reference draws a frame at 0.8 CSS px per frame px (390px screen)

export type BedSlot = { id: number; foot: [number, number]; bed: [number, number]; size: [number, number] };
export const BEDS: BedSlot[] = (slots.slots.empty as { id: number; foot: number[]; bed_xy: number[]; size: number[] }[]).map((s) => ({
  id: s.id,
  foot: [s.foot[0]!, s.foot[1]!],
  bed: [s.bed_xy[0]!, s.bed_xy[1]!],
  size: [s.size[0]!, s.size[1]!],
}));
/** Order beds fill in: the three the learned art tills first (0, 1, 3), then the rest. */
export const FILL_ORDER = [0, 1, 3, 2, 4, 5] as const;
export const BEDS_PER_SCENE = BEDS.length;

/** Which beds the shipped art already draws tilled, per art variant. */
const DRAWN: Record<'empty' | 'sprout' | 'learned', number[]> = { empty: [], sprout: [0], learned: [0, 1, 3] };

/** Pick the art variant that tills the most beds without tilling an empty one. */
export function sceneFor(count: number): { art: 'empty' | 'sprout' | 'learned'; extraSoil: number[] } {
  const occupied = FILL_ORDER.slice(0, Math.min(count, BEDS_PER_SCENE)) as readonly number[];
  const art = count >= 3 ? 'learned' : count >= 1 ? 'sprout' : 'empty';
  const drawn = DRAWN[art];
  return { art, extraSoil: occupied.filter((b) => !drawn.includes(b)) };
}

/** Split an ordered garden into scenes of six; returns the scene index and the bed for entry `i`. */
export function placeOf(index: number): { scene: number; bed: BedSlot } {
  const scene = Math.floor(index / BEDS_PER_SCENE);
  const bed = BEDS[FILL_ORDER[index % BEDS_PER_SCENE]!]!;
  return { scene, bed };
}
