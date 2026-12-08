import { analyzeFrame } from './screen-signal';

/**
 * Decode a captured frame to a small canvas and run the pure analyzer. Reads pixels only: no EXIF, no
 * location, nothing stored or uploaded. Any failure answers "not suspicious" - an optional friction check
 * must never be the reason a real photograph is held back.
 */
export async function isFileSuspect(file: File): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return analyzeFrame({ width, height, rgba: data }).suspicious;
    } finally {
      bitmap.close();
    }
  } catch {
    return false;
  }
}
