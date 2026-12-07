/**
 * returnTo: where to send somebody after they sign in.
 *
 * A validated, same-origin, RELATIVE, app-route-only path. It travels through the URL
 * (and through the email redirect URL) and is read once on arrival. It is NEVER written to
 * storage: a global key would hand one account's destination to the next on a shared
 * device, the shape this repo has shipped before (see the import offer and the unlock
 * record, both keyed per account).
 *
 * The optional tracked target is a herb id. It is DISPLAY-ONLY: it may change which card a
 * page highlights and nothing else. It must never reach the identify request, the capture
 * receipt or any claim, because a hint that biased the identifier would be a way to steer
 * a result toward a card. `return-to.test.ts` asserts that boundary.
 *
 * Pure: imports no store, reducer or progression module.
 */
import { getCatalogueEntry } from './catalogue';

export const RETURN_TO_PARAM = 'returnTo';
export const TARGET_PARAM = 'target';
export const RETURN_TO_MAX_LENGTH = 120;

const EXACT_ROUTES = ['/scan', '/garden', '/quests', '/herbdex', '/herbdex/research', '/profile', '/seed-shelf'];
const SEGMENT = /^[a-z0-9][a-z0-9-]*$/;

/** Returns the normalised path (trailing slash, as the export serves it) or null. */
export function sanitizeReturnTo(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length === 0 || raw.length > RETURN_TO_MAX_LENGTH) return null;
  // Percent-encoding, backslash, control characters, whitespace, query, fragment and colon
  // are refused outright rather than decoded and re-checked: decoding is where the tricks
  // (%2f%2f, %5c, %2e%2e, double encoding) live.
  if (/[%\\\u0000-\u001f\u007f?#:\s]/.test(raw)) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  const segments = raw.slice(1).replace(/\/$/, '').split('/');
  if (segments.some((s) => !SEGMENT.test(s))) return null; // rejects '', '.', '..'
  const path = '/' + segments.join('/');
  let ok = EXACT_ROUTES.includes(path);
  if (!ok && segments.length === 2 && segments[0] === 'herbdex') {
    ok = getCatalogueEntry(segments[1] ?? '') !== undefined;
  }
  return ok ? path + '/' : null;
}

type ParamSource = { get(name: string): string | null } | string | null | undefined;

function paramsOf(source: ParamSource): { get(name: string): string | null } | null {
  if (!source) return null;
  return typeof source === 'string' ? new URLSearchParams(source) : source;
}

export function returnToFrom(searchParams: ParamSource): string | null {
  return sanitizeReturnTo(paramsOf(searchParams)?.get(RETURN_TO_PARAM));
}

/** A herb id that exists in the approved catalogue, else null. DISPLAY-ONLY. */
export function validTarget(id: unknown): string | null {
  if (typeof id !== 'string' || !SEGMENT.test(id)) return null;
  return getCatalogueEntry(id) ? id : null;
}

export function targetFrom(searchParams: ParamSource): string | null {
  return validTarget(paramsOf(searchParams)?.get(TARGET_PARAM));
}

/**
 * `path` (a plain app path, no query) with a validated returnTo and optional target
 * appended. An invalid returnTo returns `path` unchanged, so a bad value cannot ride along.
 */
export function withReturnTo(
  path: string,
  returnTo: string | null | undefined,
  target?: string | null,
): string {
  const safe = sanitizeReturnTo(returnTo);
  if (!safe) return path;
  const q = new URLSearchParams({ [RETURN_TO_PARAM]: safe });
  const t = validTarget(target);
  if (t) q.set(TARGET_PARAM, t);
  return `${path}?${q.toString()}`;
}

/** A short plain-words name for a validated return path, for "you will go back to ..." copy. */
export function returnLabel(path: string | null | undefined): string | null {
  const safe = sanitizeReturnTo(path);
  if (!safe) return null;
  const labels: Record<string, string> = {
    '/scan/': 'Scan',
    '/garden/': 'your Garden',
    '/quests/': 'Quests',
    '/herbdex/': 'your Collection',
    '/herbdex/research/': 'Field Research',
    '/profile/': 'your profile',
    '/seed-shelf/': 'the Seed Shelf',
  };
  if (labels[safe]) return labels[safe];
  return safe.startsWith('/herbdex/') ? 'that card' : null;
}
