import { describe, expect, it } from 'vitest';
import { BAND_STOPS, EDGE_APPEARS_AT, EDGE_FULL_AT, edgeSides, MIN_TICK_GAP_MS, bandStop, leanDegrees, shouldTick, smooth, tiltFromOrientation } from './card-tilt';

describe('card tilt maths', () => {
  it('measures from the first pose, however the phone is held', () => {
    expect(tiltFromOrientation(60, 5, { beta: 60, gamma: 5 })).toEqual({ x: 0, y: 0 });
    expect(tiltFromOrientation(90, 5, { beta: 60, gamma: 5 }).y).toBeGreaterThan(0);
    expect(tiltFromOrientation(60, -40, { beta: 60, gamma: 5 }).x).toBe(-1);
  });
  it('clamps and smooths', () => {
    expect(tiltFromOrientation(500, 500, { beta: 0, gamma: 0 })).toEqual({ x: 1, y: 1 });
    const step = smooth({ x: 0, y: 0 }, { x: 1, y: 1 });
    expect(step.x).toBeGreaterThan(0);
    expect(step.x).toBeLessThan(0.5);
  });
  it('sweeps the band across a fixed number of stops', () => {
    expect(bandStop(-1)).toBe(0);
    expect(bandStop(1)).toBe(BAND_STOPS - 1);
    expect(new Set([-1, -0.5, 0, 0.5, 1].map(bandStop)).size).toBeGreaterThan(2);
  });
  it('ticks once per new stop and never faster than the minimum gap; a still card is silent', () => {
    expect(shouldTick(2, 3, 1000, 0)).toBe(true);
    expect(shouldTick(2, 2, 5000, 0)).toBe(false);
    expect(shouldTick(2, 3, 1000, 1000 - MIN_TICK_GAP_MS + 1)).toBe(false);
    expect(shouldTick(2, 3, 1000, 1000 - MIN_TICK_GAP_MS)).toBe(true);
  });
  it('leans the card a few degrees at most', () => {
    const lean = leanDegrees({ x: 1, y: -1 });
    expect(Math.abs(lean.rotateX)).toBeLessThanOrEqual(12);
    expect(Math.abs(lean.rotateY)).toBeLessThanOrEqual(12);
  });
});

describe('edgeSides', () => {
  it('has no edge while the card is held roughly level', () => {
    expect(edgeSides({ x: 0, y: 0 })).toEqual({ left: 0, right: 0, top: 0, bottom: 0 });
    expect(edgeSides({ x: EDGE_APPEARS_AT - 0.01, y: -(EDGE_APPEARS_AT - 0.01) })).toEqual({ left: 0, right: 0, top: 0, bottom: 0 });
  });

  it('lights only the sides tipped toward the viewer, matching the lean direction', () => {
    const tilt = { x: 0.8, y: -0.8 };
    const lean = leanDegrees(tilt);
    // rotateY > 0 swings the LEFT side toward the viewer; rotateX > 0 swings the BOTTOM toward the viewer.
    expect(lean.rotateY).toBeGreaterThan(0);
    expect(lean.rotateX).toBeGreaterThan(0);
    const sides = edgeSides(tilt);
    expect(sides.left).toBe(1);
    expect(sides.bottom).toBe(1);
    expect(sides.right).toBe(0);
    expect(sides.top).toBe(0);
    const mirrored = edgeSides({ x: -0.8, y: 0.8 });
    expect(mirrored).toEqual({ left: 0, right: 1, top: 1, bottom: 0 });
  });

  it('rises smoothly between the thresholds', () => {
    const mid = edgeSides({ x: (EDGE_APPEARS_AT + EDGE_FULL_AT) / 2, y: 0 }).left;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(edgeSides({ x: EDGE_FULL_AT, y: 0 }).left).toBe(1);
  });
});
