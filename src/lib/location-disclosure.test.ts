import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { haversineKm, MAX_STATION_KM, stationsNear } from '../../supabase/functions/weather-observations/nws';
import { gardenWeatherDecision, reliableAreaFor } from './garden-weather';
import { parseFeed } from './while-away/station-weather';

const read = (path: string) => readFileSync(path, 'utf8');
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const list = {
  features: [
    { properties: { stationIdentifier: 'KFAR', name: 'Far, Airport' }, geometry: { coordinates: [-82.0, 34.3] } },
    { properties: { stationIdentifier: 'KGVL', name: 'Gainesville, Lee Gilmer' }, geometry: { coordinates: [-83.83, 34.27] } },
    { properties: { stationIdentifier: 'BAD!', name: 'Bad id' }, geometry: { coordinates: [-83.8, 34.3] } },
    { properties: { stationIdentifier: 'KNOC', name: 'No coordinates' } },
  ],
};

describe('weather by distance from a coarse point', () => {
  it('serves only stations within range, nearest first, with the distance', () => {
    const near = stationsNear(list, { lat: 34.3, lon: -83.8 });
    expect(near.map((s) => s.id)).toEqual(['KGVL']);
    expect(near[0]!.distanceKm).toBeLessThan(10);
    expect(stationsNear(list, { lat: 34.3, lon: -83.8 }, 3, 500).map((s) => s.id)).toEqual(['KGVL', 'KFAR']);
    expect(haversineKm(34.3, -83.8, 34.3, -83.8)).toBe(0);
    expect(MAX_STATION_KM).toBeLessThanOrEqual(100);
  });
  it('a station chosen by distance makes a broad state fully trustworthy; one near the capital gets the sky only', () => {
    // Texas lies in several ecological regions.
    expect(reliableAreaFor('TX')).toBe('approximate');
    expect(reliableAreaFor('TX', true)).toBe('ok');
    const feed = parseFeed({
      station: { id: 'KDAL', name: 'Dallas', area: 'Texas', regionId: 'us-tx', distanceKm: 12 },
      fetchedAt: 1,
      readings: [{ t: 1_000_000, sky: 'clear' }],
    })!;
    expect(feed.station.distanceKm).toBe(12);
    expect(gardenWeatherDecision('TX', feed, 1_000_000 + 60_000)).toMatchObject({ used: true, weather: 'clear' });
    const capitalFeed = { ...feed, station: { ...feed.station, distanceKm: undefined } };
    expect(gardenWeatherDecision('TX', capitalFeed, 1_000_000 + 60_000)).toMatchObject({ used: true, approximate: true });
  });
  it('the function takes a point only through the rounding helper and refuses a bad one', () => {
    const fn = strip(read('supabase/functions/weather-observations/index.ts'));
    expect(fn).toContain("error: 'bad_point'");
    expect(fn).toContain('hasOwnProperty.call(STATE_POINTS, requested)');
    expect(fn).toContain('stationsNear(list, near)');
  });
  it('the point cache is additive, has RLS on with no policy, and holds no person', () => {
    const sql = read('supabase/migrations/0026_weather_obs_point_cache.sql');
    expect(sql).toMatch(/enable row level security/);
    expect(sql.replace(/--.*$/gm, '')).not.toMatch(/create policy|user_id|account|device|photo/i);
  });
});

describe('the privacy page and the privacy manifest agree with the code', () => {
  const page = read('src/app/privacy/page.tsx');
  it('discloses every element when location is on, and keeps the old denial only when it is off', () => {
    const on = page.slice(page.indexOf('data-location-disclosure'), page.indexOf(') : ('));
    for (const phrase of [
      'approximate location', 'optional', 'set it up automatically', 'choose your area yourself', 'one decimal of a degree', 'about 11 km',
      'While You Were Away', 'identification', 'On your device only', 'weather function', 'National Weather Service', 'plant identification service',
      'Our functions do not store it', 'Remove next to Location', 'Not for tracking, not for advertising',
    ]) expect(on, phrase).toContain(phrase);
    expect(page).toContain("process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on'");
    expect(page).not.toContain('Not now');
    expect(page).toContain('does not use your device&rsquo;s location');
  });
  it('the code does what the page says: no server copy of the area, no analytics property, one profile control', () => {
    expect(strip(read('src/lib/home-area.ts'))).not.toMatch(/supabase|fetch\(|sendBeacon/);
    expect(read('src/components/profile/HomeAreaRow.tsx')).toContain('Remove');
    expect(read('src/components/profile/ProfileView.tsx')).toContain('<HomeAreaRow />');
  });
  it('the privacy manifest declares coarse location as not linked, not tracking, app functionality', () => {
    const xml = read('ios/App/App/PrivacyInfo.xcprivacy');
    const block = xml.slice(xml.indexOf('NSPrivacyCollectedDataTypeCoarseLocation'));
    expect(block.slice(0, 500)).toMatch(/Linked<\/key>\s*<false\/>[\s\S]*Tracking<\/key>\s*<false\/>[\s\S]*PurposeAppFunctionality/);
    expect(xml).toMatch(/<key>NSPrivacyTracking<\/key>\s*<false\/>/);
    expect(xml).not.toMatch(/PreciseLocation/);
  });
  it('the purpose string names the uses', () => {
    const plist = read('ios/App/App/Info.plist');
    const text = plist.match(/NSLocationWhenInUseUsageDescription<\/key>\s*<string>([^<]*)</)![1]!;
    for (const word of ['approximate', 'Set up automatically', 'region', 'weather', 'never sold', '7 miles']) expect(text).toContain(word);
    // The hint is off by default, so the string must not promise a use that does not happen.
    expect(text).not.toMatch(/identif/i);
    expect(text).not.toContain('Allow location');
  });

  it('claims no identification benefit unless the hint is switched on, and says so either way', () => {
    expect(page).toContain("process.env.NEXT_PUBLIC_ID_LOCATION_HINT === 'on'");
    const off = [...page.matchAll(/: '([^']*)',/g)].map((m) => m[1]!).join('\n');
    expect(off).toContain('It is not used to identify plants.');
    expect(off).toContain('It is not sent with your photographs to the plant identification service.');
    // Every sentence promising identification help sits in the `ID_HINT_ON ?` branch, never the default one.
    for (const m of page.matchAll(/ID_HINT_ON\s*\?\s*'([^']*)'\s*:\s*'([^']*)'/g)) {
      expect(m[2]!).not.toMatch(/improve plant identification|passes it to the plant identification service/);
    }
  });
});
