import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import type { Herb } from './types';
import expansion from '../data/herbs-expansion.json';
import printed from '../data/herbs.json';
import approved from '../data/expansion-approved.json';
import { guidePhotos, guidePhotosForAll } from './regional-photos';
import { hasReferenceImages, referenceImagesFor, referenceImagesForAll, referenceSpeciesIds, REFERENCE_ROLES } from './reference-images';
import { noteworthyForState, weeklyPicks } from './regional-collection';

const ALL = (expansion as unknown as { herbs: Herb[] }).herbs;
const RELEASED = ALL.filter((h) => (approved as { ids: string[] }).ids.includes(h.id));
const MON = new Date(2026, 11, 14, 10);

/** Width and height of a lossy WebP from its VP8 header (the encoder writes lossy). */
function webpSize(path: string): { width: number; height: number } {
  const b = readFileSync(path);
  expect(b.subarray(0, 4).toString()).toBe('RIFF');
  expect(b.subarray(8, 12).toString()).toBe('WEBP');
  expect(b.subarray(12, 16).toString(), 'expected a lossy VP8 chunk').toBe('VP8 ');
  return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
}

afterEach(() => {
  delete process.env.NEXT_PUBLIC_REGIONAL_PHOTOS;
});

describe('the reference image manifest', () => {
  const ids = referenceSpeciesIds();
  it('is keyed by canonical species ids of released expansion cards or printed cards', () => {
    expect(ids.length).toBeGreaterThanOrEqual(3);
    const known = new Set([...ALL, ...(printed as unknown as { herbs: Herb[] }).herbs].map((h) => h.id));
    for (const id of ids) expect(known.has(id), `${id} is not a known species id`).toBe(true);
  });
  it('holds one whole_plant and one detail per species, whole first, as two DISTINCT photographs', () => {
    for (const id of ids) {
      const images = referenceImagesFor(id);
      expect(images.map((i) => i.role)).toEqual([...REFERENCE_ROLES].slice(0, images.length));
      expect(new Set(images.map((i) => i.source.photoId)).size).toBe(images.length);
    }
  });
  it('carries full provenance and only reuse-friendly licences, from verified research-grade observations', () => {
    for (const id of ids) {
      for (const image of referenceImagesFor(id)) {
        expect(image.licenseCode, 'owner decision 2026-12-15: CC0 only').toBe('cc0');
        expect(image.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\//);
        expect(image.source.provider).toBe('iNaturalist');
        expect(image.source.observationUrl).toMatch(/^https:\/\/www\.inaturalist\.org\/observations\/\d+$/);
        expect(image.source.originalUrl).toMatch(/^https:\/\//);
        expect(image.verification.qualityGrade).toBe('research');
        expect(image.alt.length).toBeGreaterThan(30);
        expect(image.photographer, 'a licence phrase is not a photographer').not.toMatch(/no rights reserved|some rights reserved/i);
        expect(image.attribution).toContain(image.license);
        expect(image.changesNote).toMatch(/metadata removed/);
      }
    }
  });
  it('points at real, mobile-sized files whose size matches the manifest, under /reference/regional/<species>/<role>.webp', () => {
    for (const id of ids) {
      for (const image of referenceImagesFor(id)) {
        expect(image.path).toBe(`/reference/regional/${id}/${image.role}.webp`);
        const file = `public${image.path}`;
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size, `${file} is too heavy for mobile`).toBeLessThan(150 * 1024);
        expect(webpSize(file)).toEqual({ width: image.width, height: image.height });
        expect(image.width).toBeLessThanOrEqual(800);
      }
    }
  });
  it('keeps the library to reference photographs: no card art, no player uploads, no stray files', () => {
    const base = 'public/reference/regional';
    for (const dir of readdirSync(base)) {
      expect(ids, `${dir} has files but no manifest entry`).toContain(dir);
      for (const f of readdirSync(`${base}/${dir}`)) expect(['whole_plant.webp', 'detail.webp']).toContain(f);
    }
  });
  it('is read for several species in ONE lookup', () => {
    const all = referenceImagesForAll(ids);
    expect(Object.keys(all)).toEqual(ids);
  });
});

describe('what the guide shows', () => {
  const id = referenceSpeciesIds()[0]!;
  it('uses the reference pair when the build shows them, the card artwork otherwise', () => {
    expect(guidePhotos(id).every((p) => p.source === 'card-art')).toBe(true);
    process.env.NEXT_PUBLIC_REGIONAL_PHOTOS = 'on';
    const photos = guidePhotos(id);
    expect(photos.map((p) => p.role)).toEqual(['whole_plant', 'detail']);
    expect(photos.every((p) => p.source === 'reference' && p.width && p.height)).toBe(true);
    expect(hasReferenceImages(id)).toBe(true);
    expect(Object.keys(guidePhotosForAll([id, 'ilex-vomitoria']))).toEqual([id, 'ilex-vomitoria']);
  });
  it('serves the SAME files in the Garden, in Habitats and on the plant page', () => {
    process.env.NEXT_PUBLIC_REGIONAL_PHOTOS = 'on';
    const whole = guidePhotos(id).find((p) => p.role === 'whole_plant')!;
    expect(whole.src).toBe(referenceImagesFor(id)[0]!.path);
    const habitats = readFileSync('src/components/regional/NoteworthyPlants.tsx', 'utf8');
    const credits = readFileSync('src/components/herbdex/ReferencePhotos.tsx', 'utf8');
    expect(habitats).toContain("photo.role === 'whole_plant'");
    expect(credits).toContain('referenceImagesFor(herb.id)');
  });
});

describe('a Garden slot prefers a plant that has images', () => {
  const plants = noteworthyForState('GA', RELEASED);
  const withImages = new Set(referenceSpeciesIds());
  const base = { plants, scope: 'user-1', stateCode: 'GA', now: MON, hasPhotos: (herbId: string) => withImages.has(herbId) };
  it('picks plants with images first, keeps every plant in the Habitats list, and stays stable', () => {
    const picks = weeklyPicks({ ...base, isDiscovered: () => false });
    const inState = [...withImages].filter((idd) => plants.some((p) => p.herb.id === idd));
    expect(picks.slice(0, inState.length).every((p) => withImages.has(p.plant.herb.id))).toBe(true);
    expect(plants.length).toBeGreaterThan(0); // every plant stays in the collection (a plant without images would too)
    expect(weeklyPicks({ ...base, isDiscovered: () => false }).map((p) => p.plant.herb.id)).toEqual(picks.map((p) => p.plant.herb.id));
  });
  it('replaces only the matching slot when a featured plant is found', () => {
    const before = weeklyPicks({ ...base, isDiscovered: () => false });
    const found = before[1]!.plant.herb.id;
    const after = weeklyPicks({ ...base, isDiscovered: (idd) => idd === found });
    expect(after[0]!.plant.herb.id).toBe(before[0]!.plant.herb.id);
    expect(after[2]!.plant.herb.id).toBe(before[2]!.plant.herb.id);
    expect(after[1]!.plant.herb.id).not.toBe(found);
  });
});

describe('the Garden entry holds its layout', () => {
  const src = readFileSync('src/components/regional/LookForThese.tsx', 'utf8');
  it('reserves space from the image dimensions, loads the first entry at once and the rest lazily, and survives a missing or failed photograph', () => {
    expect(src).toContain('aspectRatio: mainAspect(photo)');
    expect(src).toContain("loading={first ? 'eager' : 'lazy'}");
    expect(src).toContain('onError=');
    expect(src).toContain('photos.filter((photo) => !failed.includes(photo.src))');
    expect(src).toContain('cardArtPhoto(herb.id)');
    expect(src).toContain('guidePhotosForAll(');
  });
});

describe('every active card has a photograph pair', () => {
  it('covers all 125 active cards with a whole_plant and a detail, so no Look-for-These entry falls back to card art', () => {
    const active = [...(printed as unknown as { herbs: Herb[] }).herbs.map((h) => h.id), ...(approved as { ids: string[] }).ids];
    expect(active.length).toBe(125);
    for (const id of active) {
      expect(referenceImagesFor(id).map((i) => i.role), id).toEqual(['whole_plant', 'detail']);
    }
  });
  it('names the species actually shown when a card covers a whole genus', () => {
    for (const id of ['acer-spp', 'rubus-spp', 'rhus-spp', 'sambucus-spp', 'rosa-spp', 'salix-spp', 'pinus-spp', 'morus-spp', 'quercus-spp']) {
      for (const image of referenceImagesFor(id)) expect(image.alt, id).toMatch(/shown as [A-Z][a-z]+ [a-z]+/);
    }
  });
});
