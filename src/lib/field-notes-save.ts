import type { ObservationChannel } from './scan-flow';
import { markLookupOnly } from './sighting-dates';
import type { LogSightingInput } from './sightings-store';
import { observedTaxonFields } from './scans';
import type { ScanCandidate } from './plant-match';
import { stateByCode } from './species-regions';

/**
 * "SAVE TO FIELD NOTES": the optional journal entry a player can write from a scan result.
 *
 * Pure, so every rule below is testable without a browser. The component is `SaveToFieldNotes.tsx`; the writer is the
 * existing sightings facade, so a signed-in save goes to Supabase and a signed-out one to the device, with no second
 * path to keep in step.
 *
 * WHAT THIS CAN AND CANNOT DO
 *  - It writes ONE sighting per observation. The id is derived from the observation, so a second tap, a re-render or a
 *    save-after-confirm is the same row, never a second one (`fieldNoteId`).
 *  - It NEVER stores coordinates. A `Sighting` has no coordinate field at all; the only place is `region`, a state name,
 *    and only when the player turns the toggle on and has a home area saved. GPS is never read here.
 *  - Only an in-app CAMERA observation (`collect`) may count toward mastery. Everything else is saved as a lookup-only
 *    note (`markLookupOnly`), which the shared counter ignores on the client AND on the server's re-derivation.
 *  - It awards nothing: no XP, no card, no board point. It does not call `discover()`.
 *  - A photo is kept only as the re-encoded copy `prepareImage` makes (EXIF and its GPS are dropped by the re-encode;
 *    there is no code path that stores the original bytes). That happens inside the facade, not here.
 */

/** The id every write for one observation shares. `key` is the server-minted observation id, or a per-result uuid. */
export function fieldNoteId(observationKey: string): string {
  return `sighting_scan_${observationKey.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64)}`;
}

/** A per-run fallback key for a result the server gave no observation id. Random, because it only has to be unique. */
export function newObservationKey(): string {
  return `run${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** A photograph the player can keep. Only the file is needed; the rest of an `ObservationPhoto` is not stored. */
export interface KeepablePhoto {
  readonly file: File;
}

/**
 * THE DEFAULT: the FIRST photograph is selected, the others are not.
 *
 * One sighting row holds ONE photograph (`photoId`), so more than one cannot be kept without a schema change, and the
 * choice is therefore a radio group with a "No photo" option rather than checkboxes. The first photograph is
 * pre-selected because the player pressed Save to keep the plant they just photographed, and the first is the one the
 * scan led with; choosing "No photo" is one tap and saves a note only.
 */
export function defaultKeptPhoto(photos: readonly KeepablePhoto[]): number | null {
  return photos.length > 0 ? 0 : null;
}

/** The area name a saved home area may put on an entry: the STATE name, never a town, never a coordinate. */
export function approximateLocationLabel(area: { state: string } | null | undefined): string | null {
  if (!area) return null;
  return stateByCode(area.state)?.name ?? null;
}

export interface FieldNoteDraft {
  readonly herbId: string;
  readonly candidate: ScanCandidate;
  readonly provider?: string;
  /** YYYY-MM-DD, the player's local day. Editable. */
  readonly date: string;
  readonly notes: string;
  /** The state name when (and only when) the location toggle is on; otherwise null. */
  readonly region: string | null;
  /** The photograph to keep, or null for a note only. */
  readonly photo: File | null;
  /** How the observation was captured. Anything but `collect` is saved as a lookup-only note. */
  readonly channel: ObservationChannel;
}

/** Whether an observation of this channel may count toward mastery. Mirrors `collectAllowed`; nothing else qualifies. */
export function countsTowardMastery(channel: ObservationChannel): boolean {
  return channel === 'collect';
}

/** The sighting to write. The observed-taxon fields are the same mapping the confirm path uses. */
export function buildFieldNote(draft: FieldNoteDraft, observationKey: string): LogSightingInput {
  const taxon = observedTaxonFields(draft.candidate, draft.provider);
  const notes = draft.notes.trim();
  return {
    id: fieldNoteId(observationKey),
    herbId: draft.herbId,
    date: draft.date,
    region: draft.region ?? undefined,
    notes: notes || undefined,
    photo: draft.photo,
    ...taxon,
    identificationProvider: countsTowardMastery(draft.channel)
      ? taxon.identificationProvider
      : markLookupOnly(taxon.identificationProvider),
  };
}
