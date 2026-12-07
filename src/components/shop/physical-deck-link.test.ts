import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PHYSICAL_DECK_HREF, PHYSICAL_DECK_LABEL } from './PhysicalDeckLink';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('physical deck link', () => {
  it('opens /shop with an honest label', () => {
    expect(PHYSICAL_DECK_HREF).toBe('/shop');
    expect(PHYSICAL_DECK_LABEL).toBe('See the physical deck');
    expect(PHYSICAL_DECK_LABEL).not.toMatch(/buy|\$|price|stock|left|limited|ships/i);
  });
  it('makes no sale, price or stock claim and records nothing', () => {
    const src = read('./PhysicalDeckLink.tsx').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/displayPrice|isCommerceLive|paymentLink|track\(/);
  });
  it('every DeckCta placement still goes to /shop, never straight to checkout', () => {
    const src = read('./DeckCta.tsx');
    expect(src).toMatch(/<Link href="\/shop"/);
    expect(src).not.toMatch(/checkoutLink|href=\{paymentLink/);
  });
});
