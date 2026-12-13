import { describe, expect, it } from 'vitest';
import { whileAwayMode } from './flag';

describe('the While you were away flag', () => {
  it('knows five modes and treats everything else as off', () => {
    for (const mode of ['fixture', 'on', 'station', 'station-preview'] as const) expect(whileAwayMode(mode)).toBe(mode);
    for (const bad of [undefined, '', 'ON', 'Station', 'station ', 'live', 'weather']) expect(whileAwayMode(bad)).toBe('off');
  });
});
