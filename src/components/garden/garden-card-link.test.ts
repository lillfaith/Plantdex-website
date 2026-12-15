import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the Garden offers the selected plant\'s card', () => {
  const src = readFileSync('src/components/garden/GardenCompanion.tsx', 'utf8');
  it('links to the card profile from the panel below the garden, for whichever plant is selected', () => {
    expect(src).toContain('href={`/herbdex/${herbId}`}');
    expect(src).toContain('data-open-card={herbId}');
    expect(src).toContain('Open {commonName} card');
  });
  it('the panel is the one below the scene, driven by the selected plant', () => {
    const view = readFileSync('src/components/garden/GardenView.tsx', 'utf8');
    expect(view).toContain('<GardenCompanion');
    expect(view).toContain('herbId={selectedHerb.id}');
  });
});
