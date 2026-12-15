import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * THE TWO CORNER MARKS ARE 54px (75% of the 72px they briefly were), IN PIXELS, AND PAGES MAKE ROOM FOR THEM.
 *
 * The Field Board trophy and the profile badge sit in one cluster (`layout.tsx`, `data-header-marks`)
 * that is 8px from the top and 54px tall, so its bottom edge is at 62px. The sizes are px, not rem, on purpose: at 150% text the marks stay 54px and the Sign in pill does not grow wide. On a phone it is
 * `absolute` and scrolls away with the page, so only the first screenful has to clear it, and each
 * page that has content up there owns its own top spacing (a global margin would drag the cluster
 * down with it). The rendered proof is a Playwright overlap sweep at 390px; this test pins the
 * sizes and the spacing classes that sweep found necessary, so neither is quietly undone.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('header marks size', () => {
  it('draws the trophy at 54px (a pixel size, not rem)', () => {
    const src = read('src/components/leaderboard/BoardTrophyLink.tsx');
    expect(src).toMatch(/h-\[54px\] w-\[54px\]/);
    expect(src).toMatch(/text-\[27px\]/);
    expect(src).not.toMatch(/\bh-9\b/);
  });

  it('draws the avatar badge at 54px through its own size, leaving xs at 36px for everyone else', () => {
    const avatar = read('src/components/profile/ProfileAvatar.tsx');
    expect(avatar).toMatch(/size === 'badge'\s*\?\s*'h-\[54px\] w-\[54px\]'/);
    expect(avatar).toMatch(/: 'h-9 w-9'/);
    const badge = read('src/components/auth/AccountBadge.tsx');
    expect(badge).toMatch(/size="badge"/);
    expect(badge).not.toMatch(/size="xs"/);
  });

  it('keeps xs for the other callers of the avatar', () => {
    expect(read('src/components/leaderboard/BoardScreen.tsx')).toMatch(/size="xs"/);
  });

  it('draws the Sign in pill 54px tall with fixed-pixel text', () => {
    const src = read('src/components/auth/AccountBadge.tsx');
    expect(src).toMatch(/h-\[54px\] min-w-\[54px\]/);
    expect(src).toMatch(/text-\[18px\]/);
    expect(src).not.toMatch(/h-\[4\.5rem\]/);
  });

  it('is still the one cluster, in the same place, with the safe-area rule intact', () => {
    expect(read('src/app/layout.tsx')).toMatch(/fixed top-2 right-2 max-sm:absolute/);
    expect(read('src/app/globals.css')).toMatch(/\[data-header-marks\]\s*\{\s*top: calc\(0\.5rem \+ env\(safe-area-inset-top/);
  });
});

/*
 * Each entry: the page's first content must start below the cluster's 62px bottom edge on a phone.
 * `70px` is 62px plus the 8px gap the old layout kept; the smaller values are the measured
 * amounts for pages whose first element is not under the cluster's left edge.
 */
const CLEARS: [string, RegExp][] = [
  ['src/app/page.tsx', /home-top[\s\S]*pr-\[7\.5rem\]/],
  ['src/components/herbdex/CollectionHeader.tsx', /pr-\[8\.5rem\]/],
  ['src/components/world/world-header.css', /max-width: 639px\) \{ \.world-header \{ padding-top: 26px/],
  ['src/app/scan/page.tsx', /min-h-\[54px\]/],
  ['src/app/quests/page.tsx', /max-sm:pt-\[26px\]/],
  ['src/app/quests/habitats/page.tsx', /max-sm:pt-\[70px\]/],
  ['src/components/journal/JournalView.tsx', /max-sm:pr-\[10\.5rem\]/],
  ['src/app/learn/page.tsx', /max-sm:pt-\[34px\]/],
  ['src/app/learn/preparations/page.tsx', /max-sm:pt-\[34px\]/],
  ['src/app/seasons/page.tsx', /max-sm:pt-\[70px\]/],
  ['src/components/leaderboard/BoardScreen.tsx', /max-sm:pt-\[70px\]/],
  ['src/app/shop/page.tsx', /max-sm:pt-\[70px\]/],
  ['src/app/start/page.tsx', /max-sm:pt-\[70px\]/],
  ['src/app/account/reset/page.tsx', /max-sm:pt-\[70px\]/],
  ['src/components/legal/LegalPage.tsx', /max-sm:pt-\[70px\]/],
  ['src/app/globals.css', /\.pd-back \{ padding-bottom: 16px; \}/],
];

describe('pages start below the corner marks on a phone', () => {
  it.each(CLEARS)('%s', (file, pattern) => {
    expect(read(file), `${file} lost the room it makes for the 54px corner marks`).toMatch(pattern);
  });
});
