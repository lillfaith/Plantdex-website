import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOGUE } from './catalogue';
import { fieldQuestsView } from './field-quests-view';
import { activeQuest, parseQuestOrigin, questAdvance, trailStopsForPlant } from './quest-entry';
import { trailProgress } from './region-quest';
import { isFieldCard } from './field-cards';

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });

const at = '2026-12-01T00:00:00.000Z';
const found = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, at]));
const steps = trailProgress({}, 'us-ga')!.steps;
const surveyIds = new Set(steps.flatMap((s) => s.tiles.map((t) => t.herbId)));
const outsideSurvey = CATALOGUE.find((c) => !surveyIds.has(c.id) && !isFieldCard(c.id))!.id;
const fieldCard = CATALOGUE.find((c) => isFieldCard(c.id))!.id;

describe('one availability check for the Georgia trail', () => {
  it('the environment variable is read in exactly two places: the shared check, and the door that lets the bundler drop the preview', () => {
    const readers = walk('src')
      .filter((p) => /\.(ts|tsx)$/.test(p) && !p.includes('.test.'))
      .filter((p) => /process\.env\.NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW/.test(read(p)) && /process\.env\.NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW\s*(===|\)|,)/.test(read(p).replace(/\s+/g, ' ')))
      .sort();
    expect(readers).toEqual(['src/components/quests/GeorgiaQuestGate.tsx', 'src/lib/region-quest.ts']);
  });
  it('every surface asks the shared check, directly or through the function that does', () => {
    // quest board (map), trail route, habitats entry
    for (const file of ['src/app/quests/page.tsx', 'src/app/quests/habitats/page.tsx', 'src/components/quests/ExploreQuestSection.tsx']) {
      expect(read(file), file).toMatch(/georgiaQuestPreviewEnabled\(\)/);
    }
    // Home chip, Explore/Habitats stamps and the "Current trail stop" tag all read useActiveQuest -> activeQuest
    expect(read('src/components/quests/useActiveQuest.ts')).toMatch(/activeQuest\(/);
    // plant note and Scan return link
    // one gate per trail: Georgia's own flag for Georgia, the state-trails flag for every other state
    expect(read('src/lib/quest-entry.ts')).toMatch(/trailId === GEORGIA_TRAIL \? georgiaQuestPreviewEnabled\(\) : stateTrailsPreviewEnabled\(\)/);
    expect(read('src/lib/quest-entry.ts')).toMatch(/input\.enabled \?\? trailGateOpen\(trailId\)/);
    expect(read('src/components/quests/QuestScanReturn.tsx')).toMatch(/useQuestOrigin/);
    expect(read('src/components/quests/useActiveQuest.ts')).toMatch(/parseQuestOrigin\(raw\)/);
  });
  it('with the flag off there is no trail anywhere: no active quest (even if started), no Scan origin, no plant note', () => {
    const progress = found(...steps.flatMap((s) => s.tiles.map((t) => t.herbId)).slice(0, 3));
    expect(activeQuest({ regionId: 'us-ga', discoveries: progress, enabled: false })).toBeNull();
    expect(parseQuestOrigin('?quest=georgia-trail&from=woodland', false)).toBeNull();
    expect(trailStopsForPlant([...surveyIds][0]!, {}, false)).toBeNull();
  });
  it('the release build script clears the flag, so a store build cannot ship the trail by accident', () => {
    expect(read('scripts/release/build-ios-release.sh')).toMatch(/-u NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW/);
  });
});

describe('what counts toward the trail', () => {
  it('a first find in an open stop advances the trail, and says which stop', () => {
    const open = steps[0]!;
    const herb = open.tiles[0]!.herbId;
    const advance = questAdvance(found(herb), herb);
    expect(advance).not.toBeNull();
    expect(advance!.line).toMatch(/done|collected/);
  });
  it('a repeat find is not announced: the reward only reads the trail when the find was newly awarded', () => {
    expect(read('src/components/herbdex/DiscoveryCelebration.tsx')).toMatch(/questOrigin && result\.awarded \? questAdvance\(/);
  });
  it('a printed card outside the Georgia survey, and a Field Card, never advance the trail', () => {
    expect(surveyIds.has(outsideSurvey)).toBe(false);
    expect(questAdvance(found(outsideSurvey), outsideSurvey)).toBeNull();
    expect(questAdvance(found(fieldCard), fieldCard)).toBeNull();
    const view = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries: found(outsideSurvey, fieldCard) });
    expect(view.trail!.done).toBe(0);
  });
  it('the trail is a lens over discoveries: finds made before Start count once it is started, and Start itself writes nothing', () => {
    const wet = steps.find((s) => s.habitat === 'wetland')!.tiles.map((t) => t.herbId);
    const discoveries = found(...wet);
    const before = fieldQuestsView({ stateCode: 'GA', started: [], discoveries });
    const after = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries });
    expect(before.trail!.done).toBe(0);
    expect(after.trail!.done).toBeGreaterThanOrEqual(1);
    expect(Object.keys(discoveries)).toEqual(wet);
  });
});

describe('every eligible open stop advances', () => {
  it('a plant listed in several stops completes every one of them, and nothing else, when found alone', () => {
    for (const id of surveyIds) {
      const listed = steps.filter((st) => st.tiles.some((t) => t.herbId === id)).map((st) => st.habitat);
      const view = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries: found(id) });
      const done = view.trail!.stops.filter((st) => st.status === 'done').map((st) => st.habitat).sort();
      expect(done, id).toEqual([...listed].sort());
    }
  });
  it('and the reward line for that find names the stops it moved', () => {
    const multi = [...surveyIds].find((id) => steps.filter((st) => st.tiles.some((t) => t.herbId === id)).length >= 2)!;
    const advance = questAdvance(found(multi), multi)!;
    expect(advance.line).toMatch(/done/);
    expect(advance.line).toMatch(/ and /);
  });
});

describe('quest code leaves XP, eligibility and rewards alone', () => {
  it('no quest module imports the reducer, progression or reward code', () => {
    for (const file of ['src/lib/quest-entry.ts', 'src/lib/field-quests-view.ts', 'src/lib/state-selection.ts', 'src/lib/trail-start.ts', 'src/lib/trail-start-store.ts']) {
      expect(read(file), file).not.toMatch(/herbdex-reducer|from '\.\/progression'|from '@\/lib\/progression'|applyDiscovery|xpFor/);
    }
  });
});
