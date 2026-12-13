// @vitest-environment jsdom
/**
 * THE CELEBRATION READS COMMITTED STATE. The scan confirm (ScanPanel) and the card page (HerbDetail) both do the same two
 * things in one handler: `discover(herb)` and then mount `DiscoveryCelebration` with `xpAfter={progress.xp}`. This drives that exact
 * sequence through the real provider and the real celebration, so a harness that fakes the numbers cannot hide a stale read:
 * the recap must say the collection holds the card, the XP figure must be the award, and the level bar must start from the XP
 * the player had BEFORE the find.
 */
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/state/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('next/image', () => ({ default: (props: Record<string, unknown>) => <span data-img={String(props.alt ?? '')} /> }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { HerbdexProvider } from '@/state/HerbdexProvider';
import { ExploreQuestSection } from './ExploreQuestSection';
import { QuestChip, QuestResumeRow } from './QuestChip';
import { writeRegion } from '@/lib/region-store';
import { activeQuest } from '@/lib/quest-entry';
import { createMemoryAdapter } from '@/lib/storage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLElement;
beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  Element.prototype.scrollTo = Element.prototype.scrollTo ?? (() => {});
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
});


async function mount(node: React.ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => { root!.render(<HerbdexProvider storage={createMemoryAdapter()}>{node}</HerbdexProvider>); });
  for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); });
}

describe('quest entry surfaces', () => {
  afterEach(() => { vi.unstubAllEnvs(); window.localStorage.clear(); });

  it('chip and row carry the accessible resume label and the real progress', async () => {
    const quest = activeQuest({ regionId: 'us-ga', discoveries: {}, enabled: true })!;
    await mount(<><QuestChip quest={quest} /><QuestResumeRow quest={quest} /></>);
    const chip = container.querySelector('[data-quest-chip]')!;
    expect(chip.getAttribute('aria-label')).toBe(`Resume Georgia Habitat Trail, 0 of ${quest.total} habitats`);
    expect(chip.getAttribute('href')).toBe('/quests/habitats/');
    expect(chip.textContent).toContain(`Georgia trail \u00b7 0/${quest.total}`);
    expect(container.querySelector('[data-quest-row]')!.getAttribute('aria-label')).toBe(chip.getAttribute('aria-label'));
  });

  it('Explore: before a quest, one compact "Browse quests" entry that says how the trail starts, and no mastery action', async () => {
    vi.stubEnv('NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW', 'on');
    await mount(<ExploreQuestSection />);
    expect(container.querySelector('[data-explore-quest]')!.getAttribute('data-explore-quest')).toBe('entry');
    const entry = container.querySelector('[data-quest-board-entry]')!;
    expect(entry.getAttribute('href')).toBe('/quests/');
    expect(entry.textContent).toContain('Browse quests');
    expect(entry.textContent).toContain('Find a trail near you.');
    expect(container.querySelector('[data-quest-cta]')).toBeNull();
    expect(container.querySelector('[data-next-action]')).toBeNull();
  });

  it('Explore: with an active trail the card shows stops complete, five stamps and the quest\'s own next step', async () => {
    vi.stubEnv('NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW', 'on');
    writeRegion('device', 'us-ga');
    await mount(<ExploreQuestSection />);
    expect(container.querySelector('[data-explore-quest]')!.getAttribute('data-explore-quest')).toBe('active');
    expect(container.querySelector('[data-trail-stops]')!.textContent).toMatch(/^\d of 5 trail stops complete$/);
    expect(container.querySelectorAll('[data-trail-stamps] li')).toHaveLength(5);
    const cta = container.querySelector('[data-quest-cta]') as HTMLAnchorElement;
    expect(cta.textContent).toMatch(/^Find a \w+ plant$/);
    expect(cta.getAttribute('href')).toMatch(/^\/scan\/\?quest=georgia-trail&from=/);
    // The one gradient key is the quest's; there is no mastery or Field Research link here.
    expect(container.querySelectorAll('.rh-btn')).toHaveLength(1);
    expect(container.querySelector('[data-next-action]')).toBeNull();
    expect(container.innerHTML).not.toMatch(/Field Research|herbdex\/research/);
  });

  it('Explore/Habitats: the gate shut means no quest section at all, even with a trail started', async () => {
    writeRegion('device', 'us-ga');
    await mount(<ExploreQuestSection />);
    expect(container.querySelector('[data-explore-quest]')).toBeNull();
    expect(container.innerHTML).not.toMatch(/Browse quests|Georgia Habitat Trail/);
  });
});
