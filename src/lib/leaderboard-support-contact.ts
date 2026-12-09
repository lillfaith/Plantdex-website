/**
 * THE SUPPORT CONTACT. One optional variable, validated, hidden when unset.
 *
 * `NEXT_PUBLIC_SUPPORT_EMAIL` is the address the owner chose to publish for support (App Store guideline 1.2 and 5.1:
 * a way to reach somebody about content on the Field Board and about privacy). UNSET OR MALFORMED MEANS NO LINK: nothing
 * invents an address, and `legal.test.ts` still forbids a literal one in a page. It is public by design - it ends up in
 * the page and the bundle - so it must be an address the owner is happy to publish. Documented in `.env.example`.
 */
const SHAPE = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

export function supportEmail(raw: string | undefined = process.env.NEXT_PUBLIC_SUPPORT_EMAIL): string | null {
  const value = (raw ?? '').trim();
  return value.length <= 120 && SHAPE.test(value) ? value : null;
}

export function supportMailto(subject: string, raw?: string): string | null {
  const email = supportEmail(raw ?? process.env.NEXT_PUBLIC_SUPPORT_EMAIL);
  return email ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : null;
}
