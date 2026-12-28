/**
 * CARD TILT: the maths behind a collectible that leans with the phone. Pure: no DOM, no clock of its own, no storage.
 *
 * The phone reports `beta` (front-back tilt) and `gamma` (left-right tilt) in degrees. A card should not care how the phone is held, so the FIRST reading
 * becomes the neutral pose and everything is measured from it. The result is a point in a -1..1 square, smoothed so a shaky hand does not make the foil flicker.
 *
 * Haptics ride the holographic band: the band sweeps across a fixed number of stops, and crossing one fires a single light tick, never more often than
 * `MIN_TICK_GAP_MS`. A card at rest is silent, and a card held still stays silent.
 */
export interface Tilt {
  x: number;
  y: number;
}

/** Degrees of lean that read as the full -1..1 range. */
export const FULL_TILT_DEGREES = 28;
/** How much of the new reading is taken each step (1 = no smoothing). */
export const SMOOTHING = 0.18;
/** The band sweeps across this many stops; each crossing is one tick. */
export const BAND_STOPS = 6;
export const MIN_TICK_GAP_MS = 160;
/** The card leans at most this far, in degrees. */
export const MAX_LEAN_DEGREES = 12;

const clamp = (value: number, low = -1, high = 1) =>
  Math.min(high, Math.max(low, value));

export function tiltFromOrientation(
  beta: number,
  gamma: number,
  neutral: { beta: number; gamma: number },
): Tilt {
  return {
    x: clamp((gamma - neutral.gamma) / FULL_TILT_DEGREES),
    y: clamp((beta - neutral.beta) / FULL_TILT_DEGREES),
  };
}

export function smooth(
  previous: Tilt,
  next: Tilt,
  alpha: number = SMOOTHING,
): Tilt {
  return {
    x: previous.x + (next.x - previous.x) * alpha,
    y: previous.y + (next.y - previous.y) * alpha,
  };
}

/** Which stop the band is on, 0..BAND_STOPS-1, from the horizontal lean. */
export function bandStop(x: number): number {
  return Math.min(
    BAND_STOPS - 1,
    Math.floor(((clamp(x) + 1) / 2) * BAND_STOPS),
  );
}

/** One tick when the band moved to a new stop and the last tick was long enough ago. */
export function shouldTick(
  previousStop: number,
  stop: number,
  now: number,
  lastTickAt: number,
): boolean {
  return stop !== previousStop && now - lastTickAt >= MIN_TICK_GAP_MS;
}

/** The card's own lean, in degrees, for a tilt. Rotating about X follows the vertical lean; about Y the horizontal one. */
export function leanDegrees(tilt: Tilt): { rotateX: number; rotateY: number } {
  return {
    rotateX: -tilt.y * MAX_LEAN_DEGREES,
    rotateY: tilt.x * MAX_LEAN_DEGREES,
  };
}

/** How far a side must be tipped toward the viewer before its edge starts to catch the light, and how far before it is fully lit (0..1 of a full tilt). */
export const EDGE_APPEARS_AT = 0.3;
export const EDGE_FULL_AT = 0.7;

export type EdgeSides = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

const rise = (amount: number) =>
  clamp((amount - EDGE_APPEARS_AT) / (EDGE_FULL_AT - EDGE_APPEARS_AT), 0, 1);

/**
 * Strength 0..1 of the holographic edge on each side, like foil on a real card: only a side that has swung TOWARD the viewer catches the light, and a card
 * held level has no edge at all. With `leanDegrees`, a positive x turns the left side toward the viewer and a negative y (the top of the phone tipped
 * away) turns the bottom side toward the viewer.
 */
export function edgeSides(tilt: Tilt): EdgeSides {
  return {
    left: rise(tilt.x),
    right: rise(-tilt.x),
    bottom: rise(-tilt.y),
    top: rise(tilt.y),
  };
}

/** True when the device offers orientation events at all. */
export function tiltSupported(): boolean {
  return typeof window !== "undefined" && "DeviceOrientationEvent" in window;
}

type PermissionedEvent = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** iOS 13+ asks the player first, from a tap. Elsewhere there is nothing to ask. */
export function needsTiltPermission(): boolean {
  return (
    tiltSupported() &&
    typeof (window.DeviceOrientationEvent as unknown as PermissionedEvent)
      .requestPermission === "function"
  );
}

export async function requestTiltPermission(): Promise<boolean> {
  try {
    const ask = (window.DeviceOrientationEvent as unknown as PermissionedEvent)
      .requestPermission;
    if (typeof ask !== "function") return tiltSupported();
    return (await ask.call(window.DeviceOrientationEvent)) === "granted";
  } catch {
    return false;
  }
}
