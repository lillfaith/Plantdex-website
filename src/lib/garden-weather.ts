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
 * A RELIABLE STATION MATCH IS A TEST, NOT A HOPE. The shared source serves one station for the state a player chose. That speaks for the player's area
 * only when both hold:
 *   1. the feed's station was resolved for THIS state (`us-<code>`), so a feed cached for another state can never be applied; and
 *   2. the state lies inside a single ecological region (see `species-regions`). A state that spans several regions (Georgia spans two) is too broad for
 *      one station near its capital to stand in for it, so it gets no weather at all, however fresh the reading.
 * The selection is a state the player CHOSE; no location is read.
 *
 * PRECIPITATION AND WIND ONLY WHEN THE OBSERVATION SAYS SO. Cloud cover alone never produces rain, snow or a storm, however thick, and calm is never assumed to be wind.
 */
export const GARDEN_WEATHER_MAX_AGE_MS = 90 * 60_000;

/** What the sky shows: clear (sunny by day), partly cloudy, overcast (cloudy), rain, thunder, snow or windy. */
export type GardenWeather = 'clear' | 'partly' | 'overcast' | 'rain' | 'thunder' | 'snow' | 'windy';

export type WeatherDecision =
  | { used: true; weather: GardenWeather; observedAt: number; ageMs: number }
  | { used: false; reason: 'no-state' | 'broad-area' | 'station-mismatch' | 'no-feed' | 'no-reading' | 'stale' | 'future' };

/**
 * Whether the station can fairly stand in for the player's sky. WITHOUT a home point, one station near the state capital stands in for the whole state, which is
 * only fair for a state in a single ecological region. WITH a coarse home point (`nearHome`) the server serves the nearest station within range of THAT point,
 * so the state's breadth no longer matters and any covered state is fine.
 */
export function reliableAreaFor(stateCode: string | null | undefined, nearHome = false): 'ok' | 'no-state' | 'broad-area' {
  const state = stateByCode(stateCode);
  if (!state) return 'no-state';
  return nearHome || state.regions.length === 1 ? 'ok' : 'broad-area';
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
  // A station chosen by distance from the player's own point is trusted wherever the state is broad; one near the capital is not.
  const area = reliableAreaFor(stateCode, feed?.station.distanceKm !== undefined);
  if (area !== 'ok') return { used: false, reason: area };
  if (!feed) return { used: false, reason: 'no-feed' };
  if (feed.station.regionId !== `us-${String(stateCode).toLowerCase()}`) return { used: false, reason: 'station-mismatch' };
  const latest = feed.readings.reduce<SkyReading | null>((best, r) => (best && best.t >= r.t ? best : r), null);
  if (!latest) return { used: false, reason: 'no-reading' };
  const ageMs = now - latest.t;
  if (ageMs < -5 * 60_000) return { used: false, reason: 'future' };
  if (ageMs >= GARDEN_WEATHER_MAX_AGE_MS) return { used: false, reason: 'stale' };
  return { used: true, weather: weatherFromReading(latest), observedAt: latest.t, ageMs: Math.max(0, ageMs) };
}
