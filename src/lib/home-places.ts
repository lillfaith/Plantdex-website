/**
 * THE PLACES A PLAYER CAN NAME WHEN THEY DECLINE LOCATION, AND THE ANCHORS A READING IS MATCHED AGAINST.
 *
 * AN HONEST SMALL GAZETTEER. There is no offline town dataset in the repo or the sandbox, and the build
 * environment cannot fetch one, so this is not "every town": it is every state capital plus the largest city of
 * the states that are long or lopsided, 90 places, with coordinates already on the 0.1 degree grid. Choosing
 * one gives a coarse coordinate (source `manual`); a town that is not listed can still be typed as a label,
 * which carries no coordinate at all. A full places file would replace `PLACES` and nothing else.
 *
 * Loaded lazily: the welcome's manual step imports it dynamically, so no other page pays for it.
 */
import { roundCoarse } from './coarse-point';

export interface Place {
  readonly state: string;
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  readonly capital?: true;
}

const C = (state: string, name: string, lat: number, lon: number): Place => ({ state, name, lat: roundCoarse(lat), lon: roundCoarse(lon), capital: true });
const T = (state: string, name: string, lat: number, lon: number): Place => ({ state, name, lat: roundCoarse(lat), lon: roundCoarse(lon) });

export const PLACES: readonly Place[] = [
  C('AL', 'Montgomery', 32.38, -86.3), C('AZ', 'Phoenix', 33.45, -112.07), C('AR', 'Little Rock', 34.75, -92.29), C('CA', 'Sacramento', 38.58, -121.49),
  C('CO', 'Denver', 39.74, -104.99), C('CT', 'Hartford', 41.76, -72.69), C('DE', 'Dover', 39.16, -75.52), C('DC', 'Washington', 38.91, -77.04),
  C('FL', 'Tallahassee', 30.44, -84.28), C('GA', 'Atlanta', 33.75, -84.39), C('ID', 'Boise', 43.62, -116.2), C('IL', 'Springfield', 39.78, -89.65),
  C('IN', 'Indianapolis', 39.77, -86.16), C('IA', 'Des Moines', 41.59, -93.63), C('KS', 'Topeka', 39.05, -95.68), C('KY', 'Frankfort', 38.2, -84.87),
  C('LA', 'Baton Rouge', 30.45, -91.19), C('ME', 'Augusta', 44.31, -69.78), C('MD', 'Annapolis', 38.98, -76.49), C('MA', 'Boston', 42.36, -71.06),
  C('MI', 'Lansing', 42.73, -84.56), C('MN', 'Saint Paul', 44.95, -93.09), C('MS', 'Jackson', 32.3, -90.18), C('MO', 'Jefferson City', 38.58, -92.17),
  C('MT', 'Helena', 46.59, -112.04), C('NE', 'Lincoln', 40.81, -96.7), C('NV', 'Carson City', 39.16, -119.77), C('NH', 'Concord', 43.21, -71.54),
  C('NJ', 'Trenton', 40.22, -74.76), C('NM', 'Santa Fe', 35.69, -105.94), C('NY', 'Albany', 42.65, -73.76), C('NC', 'Raleigh', 35.78, -78.64),
  C('ND', 'Bismarck', 46.81, -100.78), C('OH', 'Columbus', 39.96, -83.0), C('OK', 'Oklahoma City', 35.47, -97.52), C('OR', 'Salem', 44.94, -123.04),
  C('PA', 'Harrisburg', 40.27, -76.88), C('RI', 'Providence', 41.82, -71.41), C('SC', 'Columbia', 34.0, -81.03), C('SD', 'Pierre', 44.37, -100.35),
  C('TN', 'Nashville', 36.16, -86.78), C('TX', 'Austin', 30.27, -97.74), C('UT', 'Salt Lake City', 40.76, -111.89), C('VT', 'Montpelier', 44.26, -72.58),
  C('VA', 'Richmond', 37.54, -77.44), C('WA', 'Olympia', 47.04, -122.9), C('WV', 'Charleston', 38.35, -81.63), C('WI', 'Madison', 43.07, -89.4),
  C('WY', 'Cheyenne', 41.14, -104.82),
  T('TX', 'Dallas', 32.78, -96.8), T('TX', 'Houston', 29.76, -95.37), T('TX', 'El Paso', 31.76, -106.49), T('TX', 'San Antonio', 29.42, -98.49),
  T('CA', 'Los Angeles', 34.05, -118.24), T('CA', 'San Diego', 32.72, -117.16), T('CA', 'San Francisco', 37.77, -122.42),
  T('FL', 'Miami', 25.76, -80.19), T('FL', 'Tampa', 27.95, -82.46), T('FL', 'Jacksonville', 30.33, -81.66),
  T('NY', 'New York', 40.71, -74.01), T('NY', 'Buffalo', 42.89, -78.88), T('IL', 'Chicago', 41.88, -87.63),
  T('PA', 'Philadelphia', 39.95, -75.17), T('PA', 'Pittsburgh', 40.44, -80.0), T('MI', 'Detroit', 42.33, -83.05),
  T('OH', 'Cleveland', 41.5, -81.69), T('OH', 'Cincinnati', 39.1, -84.51), T('WA', 'Seattle', 47.61, -122.33), T('WA', 'Spokane', 47.66, -117.43),
  T('OR', 'Portland', 45.52, -122.68), T('GA', 'Savannah', 32.08, -81.09), T('MT', 'Billings', 45.78, -108.5), T('NM', 'Albuquerque', 35.08, -106.65),
  T('AZ', 'Tucson', 32.22, -110.97), T('NC', 'Charlotte', 35.23, -80.84), T('TN', 'Memphis', 35.15, -90.05),
  T('MO', 'Kansas City', 39.1, -94.58), T('MO', 'St. Louis', 38.63, -90.2), T('NJ', 'Newark', 40.74, -74.17),
  T('MD', 'Baltimore', 39.29, -76.61), T('VA', 'Virginia Beach', 36.85, -75.98), T('WI', 'Milwaukee', 43.04, -87.91),
  T('NE', 'Omaha', 41.26, -95.93), T('OK', 'Tulsa', 36.15, -95.99), T('KY', 'Louisville', 38.25, -85.76),
  T('LA', 'New Orleans', 29.95, -90.07), T('AL', 'Birmingham', 33.52, -86.8), T('AL', 'Mobile', 30.69, -88.04),
  T('SC', 'Charleston', 32.78, -79.93), T('NV', 'Las Vegas', 36.17, -115.14),
];

/** The places of one state, capital first then A to Z. */
export function placesInState(state: string): readonly Place[] {
  return PLACES.filter((place) => place.state === state).sort((a, b) => Number(!!b.capital) - Number(!!a.capital) || a.name.localeCompare(b.name));
}
