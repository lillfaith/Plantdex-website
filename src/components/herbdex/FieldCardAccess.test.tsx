// @vitest-environment jsdom
/**
 * With the research screen gone, the Collection page is where a player is told how close the next
 * Field Card is and that one just unlocked. Real unlock store, stubbed progress.
 */
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { slotsUnlockedAt } from '@/lib/field-cards';
import { clearFieldCardUnlocks, recordUnlocks as crossAt } from '@/lib/unlocked-field-cards';
import { progressFromXp } from '@/lib/progression';

let xp = 0;
vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/state/HerbdexProvider', () => ({ useHerbdex: () => ({ ready: true, progress: progressFromXp(xp) }) }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));

import { FieldCardNextLine, FieldCardUnlockNotice } from './FieldCardAccess';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLElement;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  clearFieldCardUnlocks();
});
afterEach(async () => {
  await act(async () => root?.unmount());
  container.remove();
  root = null;
});
async function mount() {
  root = createRoot(container);
  await act(async () => root!.render(<><FieldCardNextLine /><FieldCardUnlockNotice /></>));
}

describe('the next Field Card line', () => {
  it('names how many are held, which is next and the XP still to go', async () => {
    xp = 100;
    await mount();
    const line = container.querySelector('[data-field-card-next]')!;
    expect(line.textContent).toContain('Field Cards 0 / 9');
    expect(line.textContent).toContain('next: Field Card 1, 500 XP to go');
    expect(line.querySelector('a')!.getAttribute('href')).toBe('#field-cards-heading');
  });

  it('says all are unlocked at the top of the ladder', async () => {
    xp = 20000;
    await mount();
    expect(container.textContent).toContain('Field Cards 9 / 9');
    expect(container.textContent).toContain('all unlocked');
  });
});

describe('the one-time unlock notice', () => {
  it('is absent until a crossing is recorded, then announces it once and can be dismissed', async () => {
    xp = 0;
    await mount();
    expect(container.querySelector('[data-field-card-unlock]')).toBeNull();

    xp = 650;
    await act(async () => {
      crossAt(xp);
    });
    const notice = container.querySelector('[data-field-card-unlock]')!;
    expect(notice).not.toBeNull();
    expect(notice.textContent).toContain('New Field Card unlocked');
    expect(notice.textContent).toContain('nothing to claim');
    expect(slotsUnlockedAt(xp)).toHaveLength(1);

    const dismiss = [...notice.querySelectorAll('button')].find((b) => b.textContent === 'Dismiss')!;
    await act(async () => dismiss.click());
    expect(container.querySelector('[data-field-card-unlock]')).toBeNull();
  });

  it('does not re-announce a card that was already recorded', async () => {
    xp = 650;
    crossAt(xp);
    await mount();
    // Recorded before this page mounted and never consumed counts as pending; dismiss clears it for good.
    const again = crossAt(xp);
    expect(again).toEqual([]);
  });
});
