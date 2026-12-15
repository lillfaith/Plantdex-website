import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OPEN_PROFILE_ANCHOR_EVENT, openProfileAnchor } from './profile-anchor';

describe('opening a section inside a plant-profile tab', () => {
  it('"Learn this card" goes through the one door, which opens the tab and then scrolls', () => {
    const tabs = readFileSync('src/components/herbdex/ProfileTabs.tsx', 'utf8');
    expect(tabs).toContain("document.addEventListener('click', onClick)"); // next/link pushState fires no hashchange; this hears the link itself
    expect(tabs).toContain('OPEN_PROFILE_ANCHOR_EVENT');
    expect(tabs).toContain("addEventListener('hashchange', fromHash)");
    expect(tabs).toMatch(/setActive\(wanted\);[\s\S]*requestAnimationFrame/); // the tab is switched before the scroll
    // The celebration's "Learn my new card" now opens the TOP of the card page, so it no longer needs the anchor door.
    expect(readFileSync('src/components/herbdex/DiscoveryCelebration.tsx', 'utf8')).toContain('cardTopHref(herb.id)');
  });
  it('dispatches a window event carrying the anchor id, and is inert without a window', () => {
    const seen: string[] = [];
    const target = new EventTarget();
    (globalThis as unknown as { window: EventTarget }).window = target;
    target.addEventListener(OPEN_PROFILE_ANCHOR_EVENT, (e) => seen.push(String((e as CustomEvent).detail)));
    openProfileAnchor('card-mastery');
    expect(seen).toEqual(['card-mastery']);
    delete (globalThis as unknown as { window?: unknown }).window;
    expect(() => openProfileAnchor('x')).not.toThrow();
  });
});
