import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compactRegionLabel, plantsFoundLabel, trailStopsLabel } from './explore-browse';
import { activeQuest } from './quest-entry';

const sel = (regions: string[], state: string | null) => ({ regions, state }) as never;

describe('habitats browse wording', () => {
  it('region control reads Georgia, not the ecoregion list', () => {
    expect(compactRegionLabel(sel(['SE', 'GC'], 'GA'))).toBe('Georgia');
    expect(compactRegionLabel(sel([], null))).toBe('Everywhere');
    expect(compactRegionLabel(sel(['SE', 'GC', 'NE'], null))).toBe('3 regions');
  });
  it('counts plants and trail stops in different words so the two cannot be confused', () => {
    expect(plantsFoundLabel(1, 31)).toBe('1 of 31 plants found');
    expect(plantsFoundLabel(1, 1)).toBe('1 of 1 plant found');
    expect(trailStopsLabel(3, 5)).toBe('3 of 5 trail stops complete');
  });
  it('the active quest exposes five stops and resumes at the next open one', () => {
    const quest = activeQuest({ regionId: 'us-ga', discoveries: {}, enabled: true })!;
    expect(quest.steps).toHaveLength(5);
    expect(quest.resumeHref).toBe(`/quests/habitats/#step-${quest.next!.habitat}`);
  });
});

const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

describe('Home carries no Field Research', () => {
  const home = code(readFileSync(join(__dirname, '../components/herbdex/ReturningHome.tsx'), 'utf8'));
  it('names none and links to none', () => {
    expect(home).not.toMatch(/Field Research|herbdex\/research|progressForTask|QuestResumeRow/);
    expect(home).toContain('researchActive: false');
    expect(home).not.toMatch(/'Field/);
  });
});

describe('Explore carries no mastery or Field Research action', () => {
  const section = code(readFileSync(join(__dirname, '../components/quests/ExploreQuestSection.tsx'), 'utf8'));
  const explorer = code(readFileSync(join(__dirname, '../components/learn/HabitatExplorer.tsx'), 'utf8'));
  it('the quest section has no NextActionButton', () => {
    expect(section).not.toMatch(/NextActionButton|Field Research/);
  });
  it('Explore drops Research and the Habitats/Learn tab switch; Habitats lives in World', () => {
    const page = readFileSync(join(__dirname, '../app/learn/page.tsx'), 'utf8');
    expect(page).not.toMatch(/href="\/habitats\/"|Explore sections|data-explore-habitats/);
    expect(page).not.toMatch(/>Research<|herbdex\/research/);
    expect(page).toMatch(/\/learn\/plants/);
    expect(page).not.toMatch(/Atlas/);
  });
  it('the browse tiles carry no "Find your first" directive', () => {
    expect(explorer).not.toMatch(/objective\.next/);
  });
});
