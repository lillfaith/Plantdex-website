import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const panel = readFileSync('src/components/garden/GardenCompanion.tsx', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const view = readFileSync('src/components/garden/GardenView.tsx', 'utf8');

describe('the bar below the Garden: the common name and a button to the card', () => {
  it('shows only the plant\'s common name; tapping a plant opens its card, so there is no Open card button', () => {
    expect(panel).not.toContain('<Link');
    expect(panel).not.toContain('Open card');
    expect(panel).toContain('{commonName}');
    expect(view).toContain('const openCard = (id: string) => router.push(`/herbdex/${id}`);');
    expect(view.match(/onClick=\{\(\) => openCard\(herbId\)\}/g)).toHaveLength(2);
    expect(panel).not.toMatch(/<button|d2-btn|onClick|PlantSprite|stage|hint|suggestion|cardNumber/);
  });
  it('is fed the selected plant only', () => {
    expect(view).toContain('<GardenCompanion herbId={selectedHerb.id} commonName={selectedHerb.commonName} />');
  });
  it('sits directly under the garden scene, above the regional guide, and only once a plant has been tapped', () => {
    const i = (t: string) => view.indexOf(t);
    expect(i('d2-gscene')).toBeLessThan(i('<GardenCompanion'));
    expect(i('<GardenCompanion')).toBeLessThan(i('<LookForThese'));
    expect(i('<LookForThese')).toBeLessThan(i('<StickyAction'));
    expect(i('<StickyAction')).toBeLessThan(i('All your plants'));
    expect(view).toContain('picked !== null && selectedHerb && selectedEntry');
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
