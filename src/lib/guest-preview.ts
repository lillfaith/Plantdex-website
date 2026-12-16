/**
 * THE GUEST CARD PREVIEW. Pure decisions plus one device flag. No store, no reducer, no progression module:
 * a preview records NOTHING in a collection, XP, coins or mastery, and this file has nowhere to put them.
 *
 * Offered ONCE PER DEVICE, to a signed-out player, after a real identification. The suggested plant's own card
 * is shown when Plantdex has one for that species; otherwise a sample card (Wild Violet) is offered and labelled
 * as a sample. A photograph the identifier could not read offers another angle instead.
 */
import type { ScanCandidate } from './plant-match';
import { bandFor } from './scan-results-view';
import { getCatalogueEntry } from './catalogue';
import { fieldNotesFor } from './card-field-notes';

export const GUEST_PREVIEW_KEY = 'plantdex.guest-preview.v1';
export const SAMPLE_CARD_ID = 'viola-sororia';

export function guestPreviewUsed(): boolean {
  try {
    return window.localStorage.getItem(GUEST_PREVIEW_KEY) === 'used';
  } catch {
    return true; // fail closed: never replay if storage is blocked
  }
}

export function markGuestPreviewUsed(): void {
  try {
    window.localStorage.setItem(GUEST_PREVIEW_KEY, 'used');
  } catch {
    /* a blocked store only costs the once-per-device memory */
  }
  window.dispatchEvent(new Event(GUEST_PREVIEW_EVENT));
}

export const GUEST_PREVIEW_EVENT = 'plantdex:guest-preview';

export function subscribeGuestPreview(listener: () => void): () => void {
  window.addEventListener(GUEST_PREVIEW_EVENT, listener);
  return () => window.removeEventListener(GUEST_PREVIEW_EVENT, listener);
}

export type GuestPreviewPlan =
  | { kind: 'card'; herbId: string; name: string; clue: string | null; cta: 'Reveal card' }
  | { kind: 'sample'; herbId: string; name: string; clue: null; cta: 'Reveal a sample card' }
  | { kind: 'retry'; cta: 'Try another angle' };

export function guestPreviewPlan(candidates: readonly ScanCandidate[], provider: string | undefined): GuestPreviewPlan {
  const lead = candidates[0];
  if (!lead) return { kind: 'retry', cta: 'Try another angle' };
  const band = bandFor(candidates, provider);
  if (band === 'weak' || band === 'none') return { kind: 'retry', cta: 'Try another angle' };
  const herb = lead.match.confirmable && lead.match.herbId ? getCatalogueEntry(lead.match.herbId) : undefined;
  if (herb) {
    const row = fieldNotesFor(herb)?.identification?.[0];
    return { kind: 'card', herbId: herb.id, name: herb.commonName, clue: row ? `${row.trait}: ${row.detail}` : null, cta: 'Reveal card' };
  }
  return { kind: 'sample', herbId: SAMPLE_CARD_ID, name: lead.commonName ?? lead.scientificName, clue: null, cta: 'Reveal a sample card' };
}
