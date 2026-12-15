import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const panel = readFileSync('src/components/garden/GardenCompanion.tsx', 'utf8');
const view = readFileSync('src/components/garden/GardenView.tsx', 'utf8');

describe('the Garden companion panel is informational', () => {
  it('has no button and no action-bar styling', () => {
    expect(panel).not.toMatch(/<button|d2-btn|onClick/);
  });
  it('has two links and nothing else: the suggested next plant, and the selected plant\'s own card; never the bar target', () => {
    expect(panel.match(/<Link/g)).toHaveLength(2);
    expect(panel).toContain('href={suggestion.href}');
    expect(panel).toContain('href={`/herbdex/${herbId}`}');
    expect(panel).not.toMatch(/href="\/scan|#card-mastery|Learn \$\{/);
  });
  it('is fed by the existing helpers rather than restating them', () => {
    expect(view).toContain('hint={nextStageHint(selectedEntry.stage)}');
    expect(view).toContain('MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[selectedEntry.stage]]');
    expect(view).toContain('nextStep ? [nextStep.herbId] : []');
  });
  it('sits below the scene and above the All your plants disclosure, and keeps the bar', () => {
    const i = (t: string) => view.indexOf(t);
    expect(i('d2-gscene')).toBeLessThan(i('<GardenCompanion'));
    expect(i('<GardenCompanion')).toBeLessThan(i('<StickyAction'));
    expect(i('<StickyAction')).toBeLessThan(i('All your plants'));
  });
  it('shows an empty state with no second Scan button', () => {
    const empty = view.slice(view.indexOf('data-empty="true"'), view.indexOf('<GardenCompanion'));
    expect(empty).toContain('Scan a plant');
    expect(empty).not.toMatch(/<Link|<button/);
  });
  it('reads no clock', () => {
    expect(panel).not.toMatch(/Date|setTimeout|setInterval|Math\.random/);
  });
});
