import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BEDS_PER_SCENE, FILL_ORDER, placeOf } from './garden-scene';
import { buildGarden } from './garden';
import { collectibleCardsInDeckOrder } from './deck';
import { getCatalogueEntry } from './catalogue';
import { emptyState } from './herbdex-state';
import { cardTopHref, herbalismHref, packetForSpecies, phaseAt, PLANTING_MS, PLANTING_TIMELINE, plantingFromSearch, plantingHref, SEED_COUNT, SEED_FALL_MS, seedStartMs, revealFromSearch, REVEAL_MS } from './planting';
import { normalizeName } from './plant-match';
import { packetRecipe } from './seed-packet';
import { mintablePacketInput } from './species-identity';

const read = (p: string) => readFileSync(p, 'utf8');

describe('the 2.2 s timeline', () => {
  it('runs packet 0-600, seeds 600-1400, soil 1400-1800, sparkle 1800-2200', () => {
    expect(PLANTING_MS).toBe(2200);
    expect(phaseAt(0)).toBe('packet');
    expect(phaseAt(599)).toBe('packet');
    expect(phaseAt(600)).toBe('seeds');
    expect(phaseAt(1399)).toBe('seeds');
    expect(phaseAt(1400)).toBe('soil');
    expect(phaseAt(1799)).toBe('soil');
    expect(phaseAt(1800)).toBe('sparkle');
    expect(phaseAt(2199)).toBe('sparkle');
    expect(phaseAt(2200)).toBe('done');
  });

  it('tumbles three or four seeds out one at a time, each inside the seeds beat', () => {
    expect(SEED_COUNT).toBeGreaterThanOrEqual(3);
    expect(SEED_COUNT).toBeLessThanOrEqual(4);
    const starts = Array.from({ length: SEED_COUNT }, (_, i) => seedStartMs(i));
    expect(starts[0]).toBe(PLANTING_TIMELINE.seedsStart);
    expect(starts.every((t, i) => i === 0 || t > starts[i - 1]!)).toBe(true);
    expect(Math.max(...starts) + SEED_FALL_MS).toBeLessThanOrEqual(PLANTING_TIMELINE.seedsEnd); // the last seed lands before the soil beat
  });

  it('the CSS uses the same numbers', () => {
    const css = read('src/components/garden/planting.css');
    expect(css).toContain('2200ms');
    expect(css).toContain("1800ms"); // the sprout and sparkle start with the soil's end
    expect(css).toMatch(/plant-reveal 2200ms steps\(1, end\)/);
    expect(css).toMatch(/0%, 81.8% \{ opacity: 0; \}/); // 81.8% of 2200 ms is 1800 ms: the plant appears with the sparkle
    expect(css).toContain('plant-seed 400ms'); // the pour is slow: each seed takes SEED_FALL_MS
  });
});

describe('the link in, and what it opens', () => {
  it('opens the Garden on that plant with a one-shot flag, and the Herbalism tab for the prompt', () => {
    expect(plantingHref('taraxacum-officinale')).toBe('/garden/?planting=taraxacum-officinale');
    expect(herbalismHref('taraxacum-officinale')).toBe('/herbdex/taraxacum-officinale#herbal-knowledge');
  });

  it('accepts only a catalogue id', () => {
    expect(plantingFromSearch('?planting=taraxacum-officinale')).toBe('taraxacum-officinale');
    expect(plantingFromSearch('?planting=nope')).toBeNull();
    expect(plantingFromSearch('?planting=<script>')).toBeNull();
    expect(plantingFromSearch('')).toBeNull();
    expect(getCatalogueEntry('taraxacum-officinale')).toBeTruthy();
  });

  it('every bed page opens on the right bed: the page is the plant\'s own index in the garden, with the existing capacity of six per page', () => {
    const state = { ...emptyState(), discoveries: Object.fromEntries(collectibleCardsInDeckOrder().slice(0, 13).map((h) => [h.id, '2026-12-01T00:00:00.000Z'])) };
    const garden = buildGarden(state, collectibleCardsInDeckOrder().map((h) => h.id));
    expect(garden).toHaveLength(13);
    garden.forEach((_, i) => {
      const { scene, bed } = placeOf(i);
      expect(scene).toBe(Math.floor(i / BEDS_PER_SCENE));
      expect(bed.id).toBe(FILL_ORDER[i % BEDS_PER_SCENE]);
    });
    // A full page (six plants) leaves no seventh bed on it: the seventh plant is on the next page.
    expect(placeOf(5).scene).toBe(0);
    expect(placeOf(6).scene).toBe(1);
  });
});

describe('the packet matches the Seed Shelf\'s', () => {
  it('draws the same recipe the shelf would for that species', () => {
    for (const name of ['Taraxacum officinale', 'Trifolium pratense', 'Oxalis stricta']) {
      expect(packetForSpecies(name)).toEqual(packetRecipe(mintablePacketInput({ speciesKey: normalizeName(name), scientificName: name })));
    }
  });
});

describe('it saves and awards nothing, and cannot plant twice', () => {
  const garden = read('src/components/garden/GardenView.tsx');
  it('the Garden and the animation never write a discovery, a stage, XP or a sighting', () => {
    for (const f of ['src/components/garden/PlantingAnimation.tsx', 'src/lib/planting.ts']) {
      expect(read(f), f).not.toMatch(/discover\(|learn\(|master\(|reconcile|applyDiscovery|addSighting|supabase|localStorage|fetch\(/);
    }
    expect(garden).not.toMatch(/\.(discover|learn|master)\(/);
  });

  it('plays once per visit: the flag is removed at once, a ref guards a second run, and reduced motion skips straight to the result', () => {
    expect(garden).toContain("window.history.replaceState(null, '', window.location.pathname);");
    expect(garden).toContain('if (!ready || handled.current) return;');
    expect(garden).toContain("window.matchMedia('(prefers-reduced-motion: reduce)').matches) afterPlanting(id, entry.stage)");
    expect(garden).toContain('if (!entry) return; // not collected: there is nothing to plant');
  });

  it('the prompt is dismissible, opens the Herbalism tab, and only appears for a newly discovered (sprout) plant', () => {
    expect(garden).toContain("setPrompt(stage === 'sprout' ? id : null)");
    expect(garden).toContain('herbalismHref(prompt)');
    expect(garden).toContain('Learn my new card');
    expect(garden).toContain('onClick={() => setPrompt(null)}');
  });

  it('the Seed Shelf offers ONLY Plant on a collected packet, and no button at all otherwise (no rescan)', () => {
    const shelf = read('src/components/seedshelf/SeedShelfView.tsx');
    const grown = shelf.slice(shelf.indexOf("status === 'grown' && herb"));
    expect(grown).toContain('plantingHref(herb.id, true)');
    expect(shelf).not.toContain("status === 'sprouted' && herb");
    expect(shelf).not.toContain('Scan it to collect');
    expect(shelf).not.toContain('In your collection');
  });

  it('a Seed Shelf planting shows the plant\'s card first, then plants; the discovery reveal does not repeat it', () => {
    expect(plantingHref('portulaca-oleracea', true)).toBe('/garden/?planting=portulaca-oleracea&reveal=card');
    expect(plantingHref('portulaca-oleracea')).not.toContain('reveal');
    expect(revealFromSearch('?planting=x&reveal=card')).toBe(true);
    expect(revealFromSearch('?planting=x')).toBe(false);
    expect(REVEAL_MS).toBeGreaterThanOrEqual(1500);
    expect(garden).toContain('PlantingCardReveal');
    expect(garden).toContain('else if (withReveal) setRevealing(id)'); // reduced motion is checked first and skips it
    const shelf = read('src/components/seedshelf/SeedShelfView.tsx');
    expect(shelf).toContain('plantingHref(herb.id, true)');
    expect(read('src/components/herbdex/DiscoveryCelebration.tsx')).toContain('plantingHref(herb.id)');
  });

  it('a plant with pending art keeps a planted seed in its bed', () => {
    expect(garden).toContain('planted seed, art coming soon');
    expect(garden).toContain('className="d2-gscene__seed"');
  });
});

describe('cardTopHref', () => {
  it('is the card page itself, with no anchor, so "Learn my new card" starts at the top', () => {
    expect(cardTopHref('taraxacum-officinale')).toBe('/herbdex/taraxacum-officinale');
    expect(cardTopHref('taraxacum-officinale')).not.toContain('#');
  });
});

describe('the planting animation is never missed by scrolling', () => {
  it('no identification path links to the planting with a tile-scroll hash, and the garden returns to the top before it plays', () => {
    expect(plantingHref('armeria-x')).not.toContain('#');
    expect(plantingHref('armeria-x', true)).not.toContain('#');
    const garden = readFileSync('src/components/garden/GardenView.tsx', 'utf8');
    expect(garden).toContain("window.history.replaceState(null, '', window.location.pathname);");
    expect(garden).toMatch(/window\.scrollTo\(\{ top: 0, left: 0, behavior: 'auto' \}\);\s*const entry = garden\.find/);
  });
});
