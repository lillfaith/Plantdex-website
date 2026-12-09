/**
 * Where a tap goes. A notification payload carries a route string; it is validated against this
 * allow-list before navigation, so a malformed or foreign payload can only ever land somewhere
 * inside the app (or be ignored).
 */
const STATIC_ROUTES = new Set([
  '/herbdex',
  '/garden',
  '/leaderboard',
  '/seasons',
  '/scan',
  '/herbdex/research',
  '/seed-shelf',
  '/profile',
  '/#card-of-the-day',
]);

export function isAllowedRoute(route: unknown): route is string {
  if (typeof route !== 'string') return false;
  if (STATIC_ROUTES.has(route)) return true;
  return /^\/herbdex\/[a-z]+(-[a-z]+)*$/.test(route);
}

export const routeForCard = (herbId: string) => `/herbdex/${herbId}`;

/** The Card of the Day section on Home. */
export const CARD_OF_THE_DAY_ROUTE = '/#card-of-the-day';
