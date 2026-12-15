/**
 * EMAIL LINKS THAT OPEN THE iPHONE APP (TEST first; behind `NEXT_PUBLIC_EMAIL_LINK_SCHEME`, default off).
 *
 * A confirmation or password-reset link is opened from Mail, so it lands in Safari, which cannot open the app's own origin (`capacitor://localhost`).
 * Pointing the link at the website instead sent a TEST build's token to the production site, which cannot use it. A custom URL scheme solves both: Supabase
 * verifies the link, then redirects to `plantdex://auth/account/reset/#access_token=...`; iOS opens PlantDex (after its one-time "Open in PlantDex?"), the
 * app maps that URL onto its OWN page and navigates there, and supabase-js reads the token from the fragment exactly as it does on the web.
 *
 * Only two destinations are accepted, the two the web flow already uses; any other path, scheme or host is ignored. Nothing here reads, stores or logs the token.
 * The scheme must be on the Supabase redirect allow-list (`plantdex://**`) or Supabase falls back to the Site URL.
 */
export const AUTH_LINK_SCHEME = 'plantdex';
export const AUTH_LINK_HOST = 'auth';
export const AUTH_LINK_ORIGIN = `${AUTH_LINK_SCHEME}://${AUTH_LINK_HOST}`;

const ALLOWED_PATHS = new Set(['/account/', '/account/reset/']);

/** The in-app path (with query and fragment) a `plantdex://auth/...` link stands for, or null for anything else. */
export function authLinkToPath(url: string): string | null {
  const match = /^plantdex:\/\/auth(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i.exec(url.trim());
  if (!match) return null;
  let path = match[1] ?? '/';
  if (!path.endsWith('/')) path += '/';
  if (!ALLOWED_PATHS.has(path)) return null;
  return `${path}${match[2] ?? ''}${match[3] ?? ''}`;
}

/** Whether this build points its emailed links at the app. A literal comparison so a bundler can drop the whole feature from a build without it. */
export function emailLinksOpenApp(): boolean {
  return process.env.NEXT_PUBLIC_NATIVE_WRAPPER === 'on' && process.env.NEXT_PUBLIC_EMAIL_LINK_SCHEME === 'on';
}
