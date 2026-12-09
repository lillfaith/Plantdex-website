/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck -- numeric kernel over typed arrays; indexes are in range by construction and covered by fixtures.
/**
 * REPRODUCED-IMAGERY SIGNALS. Pure functions over a small decoded frame: no DOM, no network, no storage,
 * no EXIF, no location. Input is pixels the caller already decoded (a downscaled canvas), output is
 * numbers and one boolean. Nothing here retains an image.
 *
 * WHAT THIS IS NOT. It does not detect presence outdoors and it cannot. It is friction against casually
 * photographing a laptop or phone screen, a printed photograph or a Plantdex card. A modified client skips
 * it entirely, and the server never sees the pixels it was computed from, so the flag is advisory.
 * Thresholds and measured error rates: docs/release/integrity/report.md.
 *
 * POLICY (`integrityVerdict`): a suspicious photo never denies anything. It asks for one more angle with the
 * in-app camera; if the set is still suspicious the result is identification-only (no card, mastery,
 * leaderboard points or future coins).
 */

export interface Frame {
  width: number;
  height: number;
  /** RGBA, row-major, like `ImageData.data`. */
  rgba: Uint8ClampedArray | Uint8Array;
}

export interface ScreenSignals {
  /** Strongest periodic spectral peak relative to its neighbourhood (screen grid or halftone). */
  peak: number;
  /** A dark, even frame on all four sides around a much brighter interior (a bezel). */
  bezel: boolean;
  /** A compact clipped-white patch with a smooth surround (glare). */
  glare: boolean;
  /** A vivid-violet rectangle frame with a card-like aspect ratio. */
  card: boolean;
  /** Which rule fired, for the report and for tests. Empty when not suspicious. */
  reasons: SuspicionReason[];
  suspicious: boolean;
}
export type SuspicionReason = 'card' | 'screen-grid-and-bezel' | 'screen-grid-and-glare' | 'strong-grid';

/** Measured on the fixtures in `src/lib/fixtures/screen-signal`; see the report. */
export const THRESHOLDS = {
  /** Peak ratio above which a periodic grid is "strong" on its own. */
  strongPeak: 20,
  /** Peak ratio above which a grid counts as present when corroborated by bezel or glare. */
  peak: 7,
  edgeStrip: 0.07,
  bezelDark: 55,
  bezelRatio: 2.2,
  glareLuma: 247,
  violetMinFraction: 0.06,
  cardAspect: [0.5, 0.82] as const,
} as const;

const SIZE = 256;

function luma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Area-average down to at most `max` on the long edge. */
export function downscale(frame: Frame, max: number): Frame {
  const scale = Math.min(1, max / Math.max(frame.width, frame.height));
  if (scale === 1) return frame;
  const w = Math.max(1, Math.round(frame.width * scale));
  const h = Math.max(1, Math.round(frame.height * scale));
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * frame.height) / h);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * frame.height) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * frame.width) / w);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * frame.width) / w));
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * frame.width + xx) * 4;
          r += frame.rgba[i]; g += frame.rgba[i + 1]; b += frame.rgba[i + 2]; n++;
        }
      const o = (y * w + x) * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
    }
  }
  return { width: w, height: h, rgba: out };
}

function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = i + k + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/**
 * Periodic structure: centre 256x256 luma, Hann window, 2-D FFT. For each frequency in the mid/high band,
 * power relative to the median power of the same radius; the maximum is the "peak ratio". Natural texture
 * has a smooth spectrum (ratio near 1-4); a pixel grid or halftone concentrates power in few bins.
 */
export function spectralPeak(frame: Frame): number {
  const f = downscale(frame, 512);
  const cx = Math.max(0, (f.width - SIZE) >> 1), cy = Math.max(0, (f.height - SIZE) >> 1);
  const w = Math.min(SIZE, f.width), h = Math.min(SIZE, f.height);
  if (w < SIZE || h < SIZE) return 0;
  const re = new Float64Array(SIZE * SIZE), im = new Float64Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = ((cy + y) * f.width + cx + x) * 4;
      const win = 0.25 * (1 - Math.cos((2 * Math.PI * x) / (SIZE - 1))) * (1 - Math.cos((2 * Math.PI * y) / (SIZE - 1)));
      re[y * SIZE + x] = luma(f.rgba[i], f.rgba[i + 1], f.rgba[i + 2]) * win;
    }
  // rows then columns
  const rr = new Float64Array(SIZE), ri = new Float64Array(SIZE);
  for (let y = 0; y < SIZE; y++) {
    rr.set(re.subarray(y * SIZE, (y + 1) * SIZE)); ri.fill(0); fft(rr, ri);
    re.set(rr, y * SIZE); im.set(ri, y * SIZE);
  }
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) { rr[y] = re[y * SIZE + x]; ri[y] = im[y * SIZE + x]; }
    fft(rr, ri);
    for (let y = 0; y < SIZE; y++) { re[y * SIZE + x] = rr[y]; im[y * SIZE + x] = ri[y]; }
  }
  const half = SIZE / 2;
  const byRadius: number[][] = Array.from({ length: half }, () => []);
  const power = (u: number, v: number) => {
    const x = (u + SIZE) % SIZE, y = (v + SIZE) % SIZE;
    return re[y * SIZE + x] ** 2 + im[y * SIZE + x] ** 2;
  };
  for (let v = -half + 1; v < half; v++)
    for (let u = 0; u < half; u++) {
      const r = Math.hypot(u, v);
      const ri2 = Math.floor(r);
      if (ri2 >= 14 && ri2 < half) byRadius[ri2].push(power(u, v));
    }
  let best = 0;
  for (let r = 14; r < half; r++) {
    const bin = byRadius[r];
    if (bin.length < 8) continue;
    const sorted = [...bin].sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1] || 1e-9;
    best = Math.max(best, sorted[sorted.length - 1] / med);
  }
  return Math.sqrt(best);
}

function edgeStats(f: Frame) {
  const sw = Math.max(2, Math.round(f.width * THRESHOLDS.edgeStrip)), sh = Math.max(2, Math.round(f.height * THRESHOLDS.edgeStrip));
  const mean = (x0: number, y0: number, x1: number, y1: number) => {
    let s = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * f.width + x) * 4; s += luma(f.rgba[i], f.rgba[i + 1], f.rgba[i + 2]); n++; }
    return s / Math.max(1, n);
  };
  const sides = [mean(0, 0, f.width, sh), mean(0, f.height - sh, f.width, f.height), mean(0, 0, sw, f.height), mean(f.width - sw, 0, f.width, f.height)];
  const interior = mean(sw * 2, sh * 2, f.width - sw * 2, f.height - sh * 2);
  return { sides, interior };
}

export function hasBezel(f: Frame): boolean {
  const { sides, interior } = edgeStats(f);
  return sides.every((s) => s < THRESHOLDS.bezelDark) && interior > THRESHOLDS.bezelRatio * Math.max(...sides, 8);
}

export function hasGlare(f: Frame): boolean {
  const n = f.width * f.height;
  let clipped = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (luma(f.rgba[o], f.rgba[o + 1], f.rgba[o + 2]) >= THRESHOLDS.glareLuma) clipped++;
  }
  const frac = clipped / n;
  if (frac < 0.012 || frac > 0.4) return false;
  // Compact: the clipped pixels' bounding box is small relative to their count (not scattered sky/speckle).
  let x0 = f.width, y0 = f.height, x1 = 0, y1 = 0;
  for (let y = 0; y < f.height; y++)
    for (let x = 0; x < f.width; x++) {
      const o = (y * f.width + x) * 4;
      if (luma(f.rgba[o], f.rgba[o + 1], f.rgba[o + 2]) >= THRESHOLDS.glareLuma) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
  const box = (x1 - x0 + 1) * (y1 - y0 + 1);
  return clipped / box > 0.45 && box < 0.5 * n;
}

/** Vivid violet (the deck's frame colour) arranged as a card-shaped frame. */
export function hasCard(f: Frame): boolean {
  const n = f.width * f.height;
  const mask = new Uint8Array(n);
  let count = 0, x0 = f.width, y0 = f.height, x1 = 0, y1 = 0;
  for (let y = 0; y < f.height; y++)
    for (let x = 0; x < f.width; x++) {
      const o = (y * f.width + x) * 4;
      const r = f.rgba[o] / 255, g = f.rgba[o + 1] / 255, b = f.rgba[o + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (mx < 0.45 || d / mx < 0.5 || mx !== b) continue;
      const hue = 60 * (4 + (r - g) / d);
      if (hue < 258 || hue > 292) continue;
      mask[y * f.width + x] = 1; count++;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  if (count / n < THRESHOLDS.violetMinFraction) return false;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const aspect = Math.min(bw, bh) / Math.max(bw, bh);
  if (aspect < THRESHOLDS.cardAspect[0] || aspect > THRESHOLDS.cardAspect[1]) return false;
  // A card is mostly violet inside its own outline, and violet reaches all four edges of that outline.
  // A flower is violet in a blob with empty corners.
  if (count / (bw * bh) < 0.45) return false;
  const sx = Math.max(2, Math.round(bw * 0.12)), sy = Math.max(2, Math.round(bh * 0.12));
  const cover = (ax: number, ay: number, bx: number, by: number) => {
    let c = 0, t = 0;
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) { c += mask[y * f.width + x]; t++; }
    return c / Math.max(1, t);
  };
  const sides = [cover(x0, y0, x1 + 1, y0 + sy), cover(x0, y1 - sy + 1, x1 + 1, y1 + 1), cover(x0, y0, x0 + sx, y1 + 1), cover(x1 - sx + 1, y0, x1 + 1, y1 + 1)];
  return sides.every((v) => v > 0.25);
}

export function analyzeFrame(input: Frame): ScreenSignals {
  const f = downscale(input, 512);
  const peak = spectralPeak(f);
  const bezel = hasBezel(f);
  const glare = hasGlare(f);
  const card = hasCard(f);
  const reasons: SuspicionReason[] = [];
  if (card) reasons.push('card');
  if (peak >= THRESHOLDS.peak && bezel) reasons.push('screen-grid-and-bezel');
  if (peak >= THRESHOLDS.peak && glare) reasons.push('screen-grid-and-glare');
  if (peak >= THRESHOLDS.strongPeak) reasons.push('strong-grid');
  return { peak, bezel, glare, card, reasons, suspicious: reasons.length > 0 };
}

export type IntegrityVerdict = 'ok' | 'ask-another' | 'identification-only';
export const MAX_ANGLES = 3;

/**
 * A lone suspicious photo asks for one more in-app angle. If that angle is clean, the first was most likely
 * a false alarm and the observation proceeds; if it is suspicious too, the set is still suspicious and the
 * result is identification-only. Never a denial: the player always gets an identification.
 */
export function integrityVerdict(photos: readonly { suspect?: boolean }[]): IntegrityVerdict {
  const suspects = photos.filter((p) => p.suspect).length;
  if (suspects === 0) return 'ok';
  if (suspects >= 2) return 'identification-only';
  return photos.length < 2 ? 'ask-another' : 'ok';
}
