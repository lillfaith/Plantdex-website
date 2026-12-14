import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { idLocationHintConsentSentence, idLocationHintEnabled } from './id-location-hint';

const read = (path: string) => readFileSync(path, 'utf8');
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

afterEach(() => vi.unstubAllEnvs());

describe('the identification location hint is off unless both switches say on', () => {
  it('the build flag defaults to off and is the literal "off" unless exactly "on"', () => {
    expect(idLocationHintEnabled()).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_ID_LOCATION_HINT', 'ON');
    expect(idLocationHintEnabled()).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_ID_LOCATION_HINT', 'on');
    expect(idLocationHintEnabled()).toBe(true);
    expect(strip(read('next.config.ts'))).toMatch(/NEXT_PUBLIC_ID_LOCATION_HINT: process\.env\.NEXT_PUBLIC_ID_LOCATION_HINT === 'on' \? 'on' : 'off'/);
  });

  it('the scan request reads the player\'s area only when the flag is on', () => {
    const scans = strip(read('src/lib/scans.ts'));
    expect(scans).toMatch(/idLocationHintEnabled\(\) \? await shareablePoint\(\) : null/);
  });

  it('the function ignores the hint fields unless IDENTIFY_LOCATION_HINT is on', () => {
    const fn = strip(read('supabase/functions/identify-plant/index.ts'));
    expect(fn).toMatch(/LOCATION_HINT_ON = \(Deno\.env\.get\('IDENTIFY_LOCATION_HINT'\) \?\? ''\)\.trim\(\) === 'on'/);
    expect(fn).toMatch(/const hint = LOCATION_HINT_ON \? coarsePointFromText\(form\.get\('hint_lat'\), form\.get\('hint_lon'\)\) : null/);
    // The hint is read in exactly one place, so nothing can use it around the switch.
    expect(fn.match(/hint_lat/g)?.length).toBe(1);
  });
});

describe('the photo-sending sheet mentions the area only when it is really sent', () => {
  it('says nothing with the hint off, even with a rounded area saved', () => {
    expect(idLocationHintConsentSentence(true)).toBeNull();
    expect(idLocationHintConsentSentence(false)).toBeNull();
  });

  it('with the hint on, says an approximate area (about 7 miles) is sent, and only when an area exists', () => {
    vi.stubEnv('NEXT_PUBLIC_ID_LOCATION_HINT', 'on');
    expect(idLocationHintConsentSentence(false)).toBeNull();
    const sentence = idLocationHintConsentSentence(true)!;
    expect(sentence).toContain('approximate area');
    expect(sentence).toContain('about 7 miles');
    expect(sentence).toContain('sent with the photos');
  });

  it('is rendered by the sheet from the player\'s own saved point', () => {
    const sheet = strip(read('src/components/scan/ProviderConsent.tsx'));
    expect(sheet).toContain('idLocationHintConsentSentence(area?.lat !== undefined && area?.lon !== undefined)');
    expect(sheet).toContain('data-consent-location-hint');
  });
});

describe('the welcome page does not promise better identification', () => {
  it('lists no identification use, and names local weather only behind the Garden weather flag', () => {
    const region = strip(read('src/components/start/WelcomeRegion.tsx'));
    expect(region).not.toMatch(/identif/i);
    expect(region).toContain("process.env.NEXT_PUBLIC_GARDEN_WEATHER === 'on'");
    expect(region).toMatch(/gardenWeather \? \['Local weather in your Garden\.'\] : \[\]/);
  });
});
