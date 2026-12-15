/**
 * REFERENCE IMAGES FOR THE REGIONAL GUIDE: the species-keyed manifest (`src/data/reference-images.json`, written only by `scripts/reference_images.py`) and its readers.
 *
 * KEYED BY THE CANONICAL SPECIES ID, NOT BY A STATE OR A SURFACE: one pair (a `whole_plant` picture and a `detail` close-up of a leaf, flower or fruit) serves World -> Garden, World -> Habitats and
 * the plant detail page in every region, from the same files under /reference/regional/. The card preview (`herb.thumb`) is a separate asset and is never part of this library; a player's scan
 * photographs live in their own store and are never read here. Every entry carries its provenance (observation URL, photographer, licence, attribution), which the plant detail page prints.
 *
 * BEHIND `NEXT_PUBLIC_REGIONAL_PHOTOS` (on in the TEST build, unset in the store build until the owner approves). With it off nothing here is read and the guide behaves as before.
 *
 * Pure and static: the manifest is a JSON import, so the metadata for every suggested plant is available together and synchronously, and the build serves the files from PlantDex's own hosting.
 */
import manifest from '../data/reference-images.json';

export const REFERENCE_ROLES = ['whole_plant', 'detail'] as const;
export type ReferenceRole = (typeof REFERENCE_ROLES)[number];

export interface ReferenceImage {
  role: ReferenceRole;
  /** Root-relative path under /public; resolve with `assetPath()`. */
  path: string;
  alt: string;
  width: number;
  height: number;
  bytes?: number;
  source: { provider: string; observationUrl: string; photoId: number; originalUrl: string };
  photographer: string | null;
  license: string;
  licenseCode: string;
  licenseUrl: string;
  attribution: string;
  changesNote: string;
  verification: { qualityGrade: string; taxonId: number; agreements: number | null; disagreements: number | null };
  retrieved: string;
}

interface Manifest {
  species: Record<string, { scientificName: string; images: ReferenceImage[] }>;
}

const SPECIES = (manifest as unknown as Manifest).species;

/** A literal comparison so a bundler can drop the whole feature from a build without the flag. */
export function regionalPhotosEnabled(): boolean {
  return process.env.NEXT_PUBLIC_REGIONAL_PHOTOS === 'on';
}

/** The images for one species, whole-plant first. Empty when the library holds none. Ignores the flag: the flag decides whether a SURFACE uses them. */
export function referenceImagesFor(herbId: string): readonly ReferenceImage[] {
  return SPECIES[herbId]?.images ?? [];
}

/** The metadata for several species in ONE lookup, which is how the Garden loads its three suggestions together. */
export function referenceImagesForAll(herbIds: readonly string[]): Readonly<Record<string, readonly ReferenceImage[]>> {
  return Object.fromEntries(herbIds.map((id) => [id, referenceImagesFor(id)]));
}

/** True when this build shows reference images and the library holds at least one for the species. */
export function hasReferenceImages(herbId: string): boolean {
  return regionalPhotosEnabled() && referenceImagesFor(herbId).length > 0;
}

export function referenceSpeciesIds(): string[] {
  return Object.keys(SPECIES);
}
