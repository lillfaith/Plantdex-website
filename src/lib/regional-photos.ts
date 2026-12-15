/**
 * THE PICTURES FOR A "LOOK FOR THESE" ENTRY: a larger whole-plant picture and, when there is one, a smaller close-up of a leaf, flower or fruit.
 *
 * ORDER OF PREFERENCE:
 *   1. the species' REFERENCE IMAGES from the manifest (`reference-images.ts`), when this build shows them: real, licensed, verified photographs served from PlantDex's own hosting;
 *   2. the reviewed reference photographs of the older Dandelion pilot (`photosFor`);
 *   3. the plant picture from the card's own artwork, cropped to its art window (never labelled or credited as a reference photograph).
 * It never borrows another species' photograph and never shows a placeholder.
 */
import { photosFor } from './reference-photos';
import { getCatalogueEntry } from './catalogue';
import { referenceImagesFor, regionalPhotosEnabled, type ReferenceRole } from './reference-images';

export interface GuidePhoto {
  src: string;
  alt: string;
  source: 'reference' | 'card-art';
  /** Intrinsic size, used to reserve the space before the file arrives. */
  width?: number;
  height?: number;
  role?: ReferenceRole;
  shows?: string;
}

const CLOSE = /leaf|flower|fruit|berr|seed|head|bloom|pod/i;

export function guidePhotos(herbId: string): GuidePhoto[] {
  if (regionalPhotosEnabled()) {
    const library = referenceImagesFor(herbId);
    if (library.length > 0) {
      return library.map((image) => ({ src: image.path, alt: image.alt, source: 'reference' as const, width: image.width, height: image.height, role: image.role }));
    }
  }
  const plant = photosFor(herbId).filter((p) => p.kind === 'plant');
  if (plant.length > 0) {
    const whole = plant.find((p) => !CLOSE.test(p.shows)) ?? plant[0]!;
    const close = plant.find((p) => p !== whole && CLOSE.test(p.shows));
    return [whole, ...(close ? [close] : [])].map((p) => ({ src: p.src, alt: p.alt, source: 'reference' as const, shows: p.shows }));
  }
  const herb = getCatalogueEntry(herbId);
  return herb ? [{ src: herb.image, alt: `${herb.commonName}, from its card`, source: 'card-art' as const }] : [];
}

/** The card artwork's plant picture alone: what an entry falls back to when none of its photographs can be shown. */
export function cardArtPhoto(herbId: string): GuidePhoto[] {
  const herb = getCatalogueEntry(herbId);
  return herb ? [{ src: herb.image, alt: `${herb.commonName}, from its card`, source: 'card-art' as const }] : [];
}

/** The pictures for several plants in one pass: the Garden's three suggestions are read together. */
export function guidePhotosForAll(herbIds: readonly string[]): Record<string, GuidePhoto[]> {
  return Object.fromEntries(herbIds.map((id) => [id, guidePhotos(id)]));
}
