import { stateByCode } from './species-regions';
import type { SkyReading, StationFeed } from './while-away/station-weather';

/**
 * THE GARDEN SKY'S WEATHER LAYER. Pure: it reads a station feed it is handed (the shared source behind "While You Were Away") and a clock it is
 * handed, and answers one question: what small pixel weather, if any, goes over the time-of-day sky? It never touches the sky phase (that is the device
 * clock), the plant rules, XP or the Garden's progression.
 *
 * ONLY THE LATEST OBSERVATION COUNTS, AND ONLY WHILE IT IS FRESH. The newest reading must be under 90 minutes old. Older, missing, or from the
 * future, and there is no weather: the normal sky stands. Nothing is carried over from an earlier reading and nothing is predicted.
 *
 * THREE TIERS OF "HOW CLOSE IS THE STATION", SO THE SKY WORKS FROM ANY STATE AND NEVER CLAIMS MORE THAN IT KNOWS.
 *   1. NEAR: the player has a coarse home point, so the station is the nearest one within range of it. Full weather (clear, partly, overcast, rain, snow, thunder, wind).
 *   2. STATE: a state inside one ecological region, where one station near the capital fairly stands in for the state. Full weather.
 *   3. APPROXIMATE: a broad state (Georgia spans two regions) with no home point. The station near the capital can be hundreds of kilometres from the player,
 *      and rain, snow, thunder and wind are local, so those are NEVER shown; only the sky cover (clear, partly, overcast) is, because that is broad.
 * In every tier the feed's station must have been resolved for THIS state (`us-<code>`), so a feed cached for another state is never applied. The state is one the
 * player chose (or their saved home state); no location is read for it. With no state at all there is no weather.
 *
 * PRECIPITATION AND WIND ONLY WHEN THE OBSERVATION SAYS SO. Cloud cover alone never produces rain, snow or a storm, however thick, and calm is never assumed to be wind.
 */
export const GARDEN_WEATHER_MAX_AGE_MS = 90 * 60_000;

/** What the sky shows: clear (sunny by day), partly cloudy, overcast (cloudy), rain, thunder, snow or windy. */
export type GardenWeather = 'clear' | 'partly' | 'overcast' | 'rain' | 'thunder' | 'snow' | 'windy';

export type WeatherDecision =
  | { used: true; weather: GardenWeather; observedAt: number; ageMs: number; approximate: boolean }
  | { used: false; reason: 'no-state' | 'station-mismatch' | 'no-feed' | 'no-reading' | 'stale' | 'future' };

/**
 * Whether the station can fairly stand in for the player's sky. WITHOUT a home point, one station near the state capital stands in for the whole state, which is
 * only fair for a state in a single ecological region. WITH a coarse home point (`nearHome`) the server serves the nearest station within range of THAT point,
 * so the state's breadth no longer matters and any covered state is fine.
 */
export function reliableAreaFor(stateCode: string | null | undefined, nearHome = false): 'ok' | 'approximate' | 'no-state' {
  const state = stateByCode(stateCode);
  if (!state) return 'no-state';
  return nearHome || state.regions.length === 1 ? 'ok' : 'approximate';
}

/** Sky cover only: what is broad enough to say from a station that may be far away. Rain, snow, thunder and wind are dropped. */
export function skyOnlyWeather(reading: SkyReading): GardenWeather {
  return weatherFromReading({ t: reading.t, sky: reading.sky });
}

/** Falling weather outranks wind, and wind outranks cloud cover; thunder outranks snow outranks rain. */
export function weatherFromReading(reading: SkyReading): GardenWeather {
  if (reading.thunder === true) return 'thunder';
  if (reading.snow === true) return 'snow';
  if (reading.rain === true) return 'rain';
  if (reading.windy === true) return 'windy';
  switch (reading.sky) {
    case 'clear':
      return 'clear';
    case 'few':
    case 'scattered':
    case 'broken':
      return 'partly';
    case 'overcast':
      return 'overcast';
  }
}

export function gardenWeatherDecision(stateCode: string | null | undefined, feed: StationFeed | null, now: number): WeatherDecision {
  // A station chosen by distance from the player's own point is trusted wherever the state is broad; one near the capital gets the sky only.
  const area = reliableAreaFor(stateCode, feed?.station.distanceKm !== undefined);
  if (area === 'no-state') return { used: false, reason: area };
  if (!feed) return { used: false, reason: 'no-feed' };
  if (feed.station.regionId !== `us-${String(stateCode).toLowerCase()}`) return { used: false, reason: 'station-mismatch' };
  const latest = feed.readings.reduce<SkyReading | null>((best, r) => (best && best.t >= r.t ? best : r), null);
  if (!latest) return { used: false, reason: 'no-reading' };
  const ageMs = now - latest.t;
  if (ageMs < -5 * 60_000) return { used: false, reason: 'future' };
  if (ageMs >= GARDEN_WEATHER_MAX_AGE_MS) return { used: false, reason: 'stale' };
  const approximate = area === 'approximate';
  return { used: true, weather: approximate ? skyOnlyWeather(latest) : weatherFromReading(latest), observedAt: latest.t, ageMs: Math.max(0, ageMs), approximate };
}
