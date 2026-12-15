/**
 * Where Supabase should send someone back to after they click a link it emailed them.
 *
 * Two links use this: the password-recovery link, and the signup confirmation link. Both
 * are built by hand rather than by `next/link`, so nothing else prefixes the base path
 * for them, and both have the same three ways to go wrong:
 *
 * They have to be ABSOLUTE — Supabase redirects the browser from its own domain, so a
 * site-relative path would resolve against Supabase, not against us.
 *
 * They have to carry the deployment's BASE PATH, because GitHub Pages serves this repo
 * from `/Plantdex-website`: `${origin}/account/reset/` 404s on the deployed site while
 * working perfectly in local dev, which is exactly the class of bug `asset-path.ts` exists
 * to stop.
 *
 * They have to keep the TRAILING SLASH. `trailingSlash: true` in next.config.ts means the
 * exported routes really are `/account/` and `/account/reset/`; asking for either without
 * the slash costs a redirect that some hosts answer by dropping the URL fragment — and the
 * fragment is where Supabase puts the token, so losing it breaks the whole flow.
 *
 * Whatever these return must also be on the Supabase project's redirect allow-list
 * (Authentication → URL Configuration), or Supabase refuses to redirect there at all.
 *
 * WHY SIGNUP NEEDS ONE TOO. Without an explicit `emailRedirectTo`, a confirmation link
 * falls back to whatever the dashboard's Site URL happens to be. That is invisible while
 * "Confirm email" is off, because no confirmation mail is ever sent — and it silently
 * becomes the whole signup path the moment it is turned on. One setting in a dashboard
 * nobody is looking at is a poor place for the base path to live when the code already
 * knows it.
 */

import { AUTH_LINK_ORIGIN } from './auth-deep-link';
import { withReturnTo } from './return-to';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const PASSWORD_RESET_PATH = '/account/reset/';

/**
 * Confirmation lands on the account page itself. supabase-js exchanges the token in the
 * fragment for a session on load and `AuthProvider`'s `onAuthStateChange` picks it up, so
 * someone arriving from their email is simply signed in and looking at their account —
 * no interstitial, and no separate route to keep in step with the allow-list.
 */
export const SIGNUP_CONFIRM_PATH = '/account/';

/**
 * WHERE AN EMAIL LINK MAY POINT FROM THE iOS APP.
 *
 * Inside the native wrapper the page origin is `capacitor://localhost`, which only the app's own
 * WebView can load: a link to it from Mail opens Safari, which cannot open it. Signup still
 * confirmed (Supabase confirms before redirecting), but a password-reset link was a dead end, so
 * nobody could recover an account from the app. Native builds therefore send email links to the
 * website, whose `/account/` and `/account/reset/` pages finish the job; the player then signs in
 * in the app. Web builds are unchanged and keep their own origin.
 */
export const NATIVE_EMAIL_LINK_ORIGIN = 'https://plantdex.online';

/**
 * `NEXT_PUBLIC_EMAIL_LINK_ORIGIN` lets a TEST build point its email links at a TEST website instead of the production one. Without it a TEST iPhone build
 * sent its confirmation and reset links to plantdex.online, which talks to the PRODUCTION Supabase project and cannot exchange a TEST token. Only a bare
 * https origin is accepted; anything else is ignored and the default applies.
 */
export function configuredEmailLinkOrigin(raw: string | undefined): string | null {
  const value = (raw ?? '').trim().replace(/\/$/, '');
  return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(value) ? value : null;
}

export function emailLinkOrigin(pageOrigin: string): string {
  if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on') return pageOrigin;
  // With `NEXT_PUBLIC_EMAIL_LINK_SCHEME=on` the links open the app itself (auth-deep-link.ts); otherwise they go to a website.
  if (process.env.NEXT_PUBLIC_EMAIL_LINK_SCHEME === 'on') return AUTH_LINK_ORIGIN;
  return configuredEmailLinkOrigin(process.env.NEXT_PUBLIC_EMAIL_LINK_ORIGIN) ?? NATIVE_EMAIL_LINK_ORIGIN;
}

function absoluteUrl(origin: string, path: string): string {
  return `${origin.replace(/\/$/, '')}${BASE_PATH}${path}`;
}

/** Absolute URL of the password-reset page for the deployment `origin` serves. */
export function passwordResetRedirectUrl(origin: string, returnTo?: string | null): string {
  return absoluteUrl(origin, withReturnTo(PASSWORD_RESET_PATH, returnTo));
}

/** Absolute URL a signup confirmation link should return to. */
export function signupConfirmRedirectUrl(origin: string, returnTo?: string | null): string {
  return absoluteUrl(origin, withReturnTo(SIGNUP_CONFIRM_PATH, returnTo));
}

/*
 * RETURN TARGET (first-find path). Both redirects may carry a validated `returnTo` query
 * (`return-to.ts`; an invalid value is dropped, never forwarded). What it CANNOT carry:
 *  - Supabase matches the redirect against its allow-list; a URL with a query string only
 *    matches if the allow-list entry has a wildcard (`.../account/**`). Otherwise Supabase
 *    falls back to the Site URL and the target is lost: the player is still signed in, just
 *    not sent back. That is a dashboard setting no test can reach (docs/custom-domain.md).
 *  - Inside the native wrapper `window.location.origin` is `capacitor://localhost`, which a
 *    mail client cannot open: the confirmation link lands in a browser, not the app. Return
 *    works for in-app password sign-in (no email step) and for web email links only.
 *  - It is never stored. A player who confirms on another device or after the URL is gone
 *    lands on /account/ with no target, which is correct.
 */
