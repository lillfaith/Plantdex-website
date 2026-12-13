import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { analyzeFrame, integrityVerdict, MAX_ANGLES, THRESHOLDS, type Frame } from './screen-signal';

/**
 * Genuine = the repo's own field photographs (field/spec-*), plus a 70% centre crop of each (a second
 * framing of the same plant). Screen / print / card = SYNTHETIC photographing-like transforms built by
 * `scripts/build_screen_fixtures.py`. These numbers are an idealised upper bound on recall; real-device
 * numbers come from docs/release/integrity/real-device-checklist.md.
 */
async function frameOf(path: string, crop = false): Promise<Frame> {
  let img = sharp(path).rotate();
  if (crop) {
    const m = await img.metadata();
    const rotated = await img.toBuffer();
    const meta = await sharp(rotated).metadata();
    const w = Math.round((meta.width ?? m.width ?? 0) * 0.7), h = Math.round((meta.height ?? m.height ?? 0) * 0.7);
    img = sharp(rotated).extract({ left: Math.round(((meta.width ?? 0) - w) / 2), top: Math.round(((meta.height ?? 0) - h) / 2), width: w, height: h });
  }
  const { data, info } = await img.resize(512, 512, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, rgba: new Uint8ClampedArray(data) };
}
const FIELD = readdirSync('field').filter((d) => d.startsWith('spec-')).flatMap((d) => readdirSync(`field/${d}`).filter((f) => f.endsWith('.jpg')).map((f) => `field/${d}/${f}`));
const FIX = 'src/lib/fixtures/screen-signal';
const fixtures = (prefix: string) => readdirSync(FIX).filter((f) => f.startsWith(prefix)).map((f) => `${FIX}/${f}`);

describe('screen signals on fixtures', () => {
  it('flags at most the one known periodic-texture crop of 48 genuine framings (measured false positives 1/48)', async () => {
    expect(FIELD.length).toBeGreaterThanOrEqual(24);
    const flagged: string[] = [];
    for (const p of FIELD) for (const crop of [false, true]) if (analyzeFrame(await frameOf(p, crop)).suspicious) flagged.push(`${p}${crop ? ' (crop)' : ''}`);
    // A leaf with a regular fine texture, cropped. Cost in the product: one extra angle, never a denial.
    expect(flagged).toEqual(['field/spec-007/spec-007_3-leaf.jpg (crop)']);
    // It decodes and analyses 48 photographs, which takes about six seconds: over vitest's 5 s default, so it failed every run (it is not flaky).
  }, 60_000);
  it.each([['screen-laptop'], ['screen-phone'], ['print'], ['card']])('flags every %s fixture', async (prefix) => {
    const list = fixtures(prefix);
    expect(list.length).toBeGreaterThanOrEqual(4);
    for (const p of list) expect(analyzeFrame(await frameOf(p)).suspicious, p).toBe(true);
  });
  it('names the card rule for card fixtures and keeps the thresholds in one table', async () => {
    const s = analyzeFrame(await frameOf(fixtures('card')[0]!));
    expect(s.reasons).toContain('card');
    expect(THRESHOLDS.strongPeak).toBeGreaterThan(THRESHOLDS.peak);
  });
  it('is a pure function of pixels: same frame, same answer, input untouched', async () => {
    const f = await frameOf(FIELD[0]!);
    const before = Uint8ClampedArray.from(f.rgba as Uint8ClampedArray);
    expect(analyzeFrame(f)).toEqual(analyzeFrame(f));
    expect(Array.from(f.rgba)).toEqual(Array.from(before));
  });
});

describe('integrityVerdict policy', () => {
  it('normal photos stay single-pass', () => {
    expect(integrityVerdict([{}])).toBe('ok');
    expect(integrityVerdict([{}, {}, {}])).toBe('ok');
  });
  it('a lone suspicious photo asks for one more angle, never a denial', () => {
    expect(integrityVerdict([{ suspect: true }])).toBe('ask-another');
  });
  it('a clean second angle clears a lone suspicious photo', () => {
    expect(integrityVerdict([{ suspect: true }, {}])).toBe('ok');
  });
  it('still suspicious after the extra angle is identification-only', () => {
    expect(MAX_ANGLES).toBe(3);
    expect(integrityVerdict([{ suspect: true }, { suspect: true }])).toBe('identification-only');
    expect(integrityVerdict([{ suspect: true }, {}, { suspect: true }])).toBe('identification-only');
  });
});
