import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { authLinkToPath, AUTH_LINK_ORIGIN } from './auth-deep-link';
import { passwordResetRedirectUrl, signupConfirmRedirectUrl } from './auth-redirect';

describe('plantdex://auth links', () => {
  it('map onto the two in-app pages the web flow already uses, keeping the query and the token fragment', () => {
    expect(authLinkToPath('plantdex://auth/account/reset/#access_token=a&refresh_token=b&type=recovery')).toBe('/account/reset/#access_token=a&refresh_token=b&type=recovery');
    expect(authLinkToPath('plantdex://auth/account/#access_token=a&type=signup')).toBe('/account/#access_token=a&type=signup');
    expect(authLinkToPath('plantdex://auth/account?returnTo=%2Fscan#x=1')).toBe('/account/?returnTo=%2Fscan#x=1');
    expect(authLinkToPath('plantdex://auth/account/reset/#error=access_denied&error_code=otp_expired')).toBe('/account/reset/#error=access_denied&error_code=otp_expired');
    expect(authLinkToPath('plantdex://auth')).toBeNull();
  });
  it('ignores every other scheme, host and path', () => {
    for (const url of [
      'https://plantdex.online/account/', 'plantdex://other/account/', 'plantdex://auth/profile/', 'plantdex://auth/../account/reset/',
      'plantdex://auth/herbdex/', 'javascript:alert(1)', 'capacitor://localhost/account/', 'plantdex://auth/account/reset/extra/', '',
    ]) expect(authLinkToPath(url), url).toBeNull();
  });
  it('is the origin a native build with the scheme flag puts in its redirect URLs', () => {
    expect(passwordResetRedirectUrl(AUTH_LINK_ORIGIN)).toBe('plantdex://auth/account/reset/');
    expect(signupConfirmRedirectUrl(AUTH_LINK_ORIGIN)).toBe('plantdex://auth/account/');
    expect(authLinkToPath(passwordResetRedirectUrl(AUTH_LINK_ORIGIN))).toBe('/account/reset/');
  });
});

describe('the app side of the link', () => {
  it('registers the scheme in Info.plist and mounts the handler behind both build flags', () => {
    const plist = readFileSync('ios/App/App/Info.plist', 'utf8');
    expect(plist).toContain('CFBundleURLSchemes');
    expect(plist).toMatch(/<string>plantdex<\/string>/);
    const handler = readFileSync('src/components/auth/AuthLinkHandler.tsx', 'utf8');
    expect(handler).toContain("process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on' || process.env.NEXT_PUBLIC_EMAIL_LINK_SCHEME !== 'on'");
    expect(handler).toContain('authLinkToPath');
    expect(handler).not.toMatch(/@capacitor/);
    expect(handler).not.toMatch(/localStorage|console\./); // never stores or logs the token
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toContain('<AuthLinkHandler />');
  });
});
