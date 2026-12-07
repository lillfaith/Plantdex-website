import { assetPath } from './asset-path';

/** D2.3 achievement insignia: `public/insignia/<achievement-id>[-locked].png`, keyed by the real id. */
export function insigniaSrc(id: string, earned: boolean): string {
  return assetPath(`/insignia/${id}${earned ? '' : '-locked'}.png`);
}
