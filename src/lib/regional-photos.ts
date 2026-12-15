/**
 * THE PHOTOGRAPHS FOR A "LOOK FOR THESE" ENTRY: a larger whole-plant picture and, when there is one, a smaller close-up of a leaf, flower or fruit.
 *
 * REAL, REVIEWED REFERENCE PHOTOGRAPHS FIRST. They come only from `photosFor` (an entry is public only once it has been reviewed and its licence checked), and are
 * ordered whole-plant first, then a close-up. None exists yet for any of the expansion plants.
 *
 * WHEN THERE IS NONE, THE ENTRY SHOWS THE PLANT PICTURE FROM THE CARD'S OWN ARTWORK, cropped to its art window. That is a picture the owner already approved for
 * the card, it is not labelled or credited as a reference photograph, and it is replaced automatically the moment a reviewed photograph is added for the plant. It never
 * borrows another species' photograph and never shows a placeholder.
 */
import { photosFor } from './reference-photos';
import { getCatalogueEntry } from './catalogue';

export interface GuidePhoto {
  src: string;
  alt: string;
  source: 'reference' | 'card-art';
  shows?: string;
}

const CLOSE = /leaf|flower|fruit|berr|seed|head|bloom|pod/i;

export function guidePhotos(herbId: string): GuidePhoto[] {
  const plant = photosFor(herbId).filter((p) => p.kind === 'plant');
  if (plant.length > 0) {
    const whole = plant.find((p) => !CLOSE.test(p.shows)) ?? plant[0]!;
    const close = plant.find((p) => p !== whole && CLOSE.test(p.shows));
    return [whole, ...(close ? [close] : [])].map((p) => ({ src: p.src, alt: p.alt, source: 'reference' as const, shows: p.shows }));
  }
  const herb = getCatalogueEntry(herbId);
  return herb ? [{ src: herb.image, alt: `${herb.commonName}, from its card`, source: 'card-art' as const }] : [];
}
