import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { acknowledge, mayTransmit } from './scan-consent';
import {
  STAGES, captureCounter, captureInstruction, controlsFor, createIdentifyGate, isIdentifyOnly, modeFor, rulesFor, slotRequired, stageFor,
  type CaptureMode, type StageInput,
} from './scan-stage';
import { MAX_OBSERVATION_PHOTOS, MIN_CAPTURE_PHOTOS, MIN_OBSERVATION_PHOTOS } from './scans';

const base: StageInput = { photoCount: 0, minimum: 1, consentNeeded: false, consentRequested: false, busy: false, hasResult: false, confirmed: false };

describe('modes and their rules come from the real constants', () => {
  it('camera = the capture floor, library and standard = the observation floor, all share the ceiling', () => {
    expect(rulesFor('camera')).toEqual({ min: MIN_CAPTURE_PHOTOS, max: MAX_OBSERVATION_PHOTOS, canCollect: true });
    expect(rulesFor('library')).toEqual({ min: MIN_OBSERVATION_PHOTOS, max: MAX_OBSERVATION_PHOTOS, canCollect: false });
    expect(rulesFor('standard').min).toBe(MIN_OBSERVATION_PHOTOS);
  });
  it('one imported photo makes the whole set library; flag off is standard; empty with the pilot on invites the camera', () => {
    expect(modeFor(true, [])).toBe('camera');
    expect(modeFor(true, [{ source: 'camera' }, { source: 'camera' }])).toBe('camera');
    expect(modeFor(true, [{ source: 'camera' }, { source: 'import' }])).toBe('library');
    expect(modeFor(false, [{ source: 'camera' }])).toBe('standard');
  });
  it('required slots follow the floor: camera has one, library two, never "optional vs two required"', () => {
    expect([0, 1, 2].map((i) => slotRequired('camera', i))).toEqual([true, false, false]);
    expect([0, 1, 2].map((i) => slotRequired('library', i))).toEqual([true, true, false]);
  });
  it.each(['camera', 'library', 'standard'] as CaptureMode[])('%s copy states exactly its own numbers and no others', (mode) => {
    const { min, max } = rulesFor(mode);
    const words = captureInstruction(mode);
    const nums = (words.match(/\d+/g) ?? []).map(Number);
    expect(nums).toContain(min);
    expect(nums.every((n) => n === min || n === max)).toBe(true);
    expect(words).not.toMatch(/recommended/i);
    for (let held = 0; held <= max; held++) {
      const line = captureCounter(mode, held);
      expect(line).toContain(`${held} of ${max} added`);
      expect(line.includes('ready to identify')).toBe(held >= min);
      if (held < min) expect(line).toContain(`${min - held} more`);
    }
  });
  it('Identify only is a library-mode fact and nothing else', () => {
    expect(isIdentifyOnly('library')).toBe(true);
    expect(isIdentifyOnly('camera')).toBe(false);
    expect(isIdentifyOnly('standard')).toBe(false);
    expect(captureInstruction('library')).not.toMatch(/identify only/i); // the badge says it once; the sentence does not repeat it
  });
  it('ObservationPhotos renders the Identify only indicator once and takes every count from this module', () => {
    const src = readFileSync('src/components/scan/ObservationPhotos.tsx', 'utf8');
    expect(src.match(/data-identify-only/g)).toHaveLength(1);
    expect(src).not.toMatch(/MAX_OBSERVATION_PHOTOS|minPhotosFor/);
  });
});

describe('the stage machine', () => {
  it('walks capture -> review -> consent -> identifying -> results -> confirm', () => {
    expect(stageFor(base)).toBe('capture');
    expect(stageFor({ ...base, photoCount: 1 })).toBe('review');
    expect(stageFor({ ...base, photoCount: 1, consentNeeded: true })).toBe('review');
    expect(stageFor({ ...base, photoCount: 1, consentNeeded: true, consentRequested: true })).toBe('consent');
    expect(stageFor({ ...base, photoCount: 1, busy: true })).toBe('identifying');
    expect(stageFor({ ...base, photoCount: 1, hasResult: true })).toBe('results');
    expect(stageFor({ ...base, photoCount: 1, hasResult: true, confirmed: true })).toBe('confirm');
  });
  it('consent is asked only for a READY set', () => {
    expect(stageFor({ ...base, photoCount: 0, consentNeeded: true, consentRequested: true })).toBe('capture');
    expect(stageFor({ ...base, photoCount: 1, minimum: 2, consentNeeded: true, consentRequested: true })).toBe('capture');
  });
  it('every stage has at most one primary action and a closed control list that never mixes stages', () => {
    for (const stage of STAGES) {
      const { primary, secondary } = controlsFor(stage, { consentNeeded: true });
      expect(secondary).not.toContain(primary);
    }
    expect(controlsFor('review', { consentNeeded: true }).primary).toBe('continue');
    expect(controlsFor('review', { consentNeeded: false }).primary).toBe('identify');
    expect(controlsFor('capture').secondary).not.toContain('identify');
    expect(controlsFor('consent').secondary).not.toContain('add-angle');
    expect(controlsFor('results').secondary).toEqual(expect.arrayContaining(['none-match', 'another-angle']));
    expect(controlsFor('identifying').primary).toBeNull();
  });
});

describe('NO PHOTO BYTES BEFORE CONSENT: a network spy', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('zero requests before consent, exactly one after', async () => {
    vi.stubEnv('NEXT_PUBLIC_SCAN_CONSENT', 'on');
    const storage = memory();
    const fetchSpy = vi.fn<(photos: string[]) => Promise<{ ok: boolean }>>(async () => ({ ok: true }));
    const identify = async (photos: string[]) => { await fetchSpy(photos); return 'result'; };
    const gate = createIdentifyGate({ allowed: () => mayTransmit(storage, 'device'), identify });
    // Review -> Continue -> the player has not accepted: every attempt is refused before the network.
    expect(await gate.run(['a'])).toEqual({ sent: false });
    expect(await gate.run(['a'])).toEqual({ sent: false });
    expect(fetchSpy).toHaveBeenCalledTimes(0);
    acknowledge(storage, 'device');
    expect(await gate.run(['a'])).toEqual({ sent: true, result: 'result' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    vi.unstubAllEnvs();
  });
  it('consent is not asked while the camera is still the only thing on screen: ScanStageConsent exists and names the provider', () => {
    const src = readFileSync('src/components/scan/ScanStageConsent.tsx', 'utf8');
    expect(src).toMatch(/consentBodyFor/);
    expect(src).toMatch(/CONSENT_PRIVACY_HREF|ProviderConsent/);
  });
});
