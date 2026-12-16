'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getCatalogueEntry } from '@/lib/catalogue';
import {
  approximateLocationLabel,
  buildFieldNote,
  countsTowardMastery,
  defaultKeptPhoto,
  fieldNoteId,
} from '@/lib/field-notes-save';
import { localDateKey } from '@/lib/research';
import type { ScanCandidate } from '@/lib/plant-match';
import type { ObservationChannel } from '@/lib/scan-flow';
import { useSightingsStore } from '@/lib/sightings-store';
import { useHomeArea } from '@/state/useHomeArea';

/**
 * A QUIET, OPTIONAL "Save to Field notes" under a scan result.
 *
 * It is deliberately a text-weight action and not a button-shaped one: the loud action on this page is the one that
 * records a find, and this is the one that keeps a note. It can run before or after that confirm and never doubles it:
 * both write the same deterministic id (`fieldNoteId`), so a sighting already written for this scan is EDITED (the
 * photograph and words are attached to it) rather than followed by a second row.
 *
 * LOCATION IS OFF. The toggle adds the STATE NAME from the player's saved home area and nothing else; it reads no GPS and
 * stores no coordinate. With no home area it is disabled and says why.
 *
 * It awards nothing. Whether the entry may count toward mastery is decided in `buildFieldNote`, from how the photographs
 * were taken, and an imported photo makes it a plain note.
 */
export interface SaveToFieldNotesProps {
  /** The candidates that name a Plantdex card; the first is the one preselected unless `confirmedHerbId` names one. */
  candidates: readonly ScanCandidate[];
  confirmedHerbId?: string | null;
  /** The photographs that were sent, snapshotted when the scan ran (the slots can be edited afterwards). */
  photos: readonly { readonly file: File }[];
  channel: ObservationChannel;
  provider?: string;
  /** The server-minted observation id, or a per-result key. The same value always yields the same journal row. */
  observationKey: string;
}

export function SaveToFieldNotes(props: SaveToFieldNotesProps) {
  const { candidates, confirmedHerbId, photos, channel, provider, observationKey } = props;
  const options = useMemo(
    () => candidates.filter((c) => c.match.confirmable && c.match.herbId && getCatalogueEntry(c.match.herbId)),
    [candidates],
  );
  const preferred = options.findIndex((c) => c.match.herbId === confirmedHerbId);
  const [choice, setChoice] = useState(preferred >= 0 ? preferred : 0);
  const candidate = options[Math.min(choice, options.length - 1)];
  const herbId = candidate?.match.herbId;
  const { area } = useHomeArea();
  const placeName = approximateLocationLabel(area);
  const { sightings, addSighting, replaceSighting } = useSightingsStore(herbId);
  const existing = sightings.find((s) => s.id === fieldNoteId(observationKey));

  const [open, setOpen] = useState(false);
  const [kept, setKept] = useState<number | null>(defaultKeptPhoto(photos));
  const [date, setDate] = useState(localDateKey);
  const [notes, setNotes] = useState('');
  // Adds the saved home state (never a coordinate) by default when there is one; the toggle stays the player's to turn off.
  const [placeChoice, setWithPlace] = useState<boolean | null>(null);
  const withPlace = placeChoice ?? Boolean(placeName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Thumbnails: object URLs minted once per photograph set (PhotoField's approach), revoked when it changes or unmounts.
  const thumbs = useMemo(() => photos.map((p) => URL.createObjectURL(p.file)), [photos]);
  useEffect(() => () => thumbs.forEach((u) => URL.revokeObjectURL(u)), [thumbs]);

  if (!candidate || !herbId) return null;
  const herb = getCatalogueEntry(herbId);
  if (!herb) return null;
  const counts = countsTowardMastery(channel);
  const done = saved;

  async function save() {
    if (!candidate || !herbId || saving) return;
    setSaving(true);
    setError(null);
    try {
      const input = buildFieldNote(
        {
          herbId,
          candidate,
          provider,
          date,
          notes,
          region: withPlace ? placeName : null,
          photo: kept === null ? null : (photos[kept]?.file ?? null),
          channel,
        },
        observationKey,
      );
      if (existing) await replaceSighting(existing, input);
      else await addSighting(input);
      setSaved(true);
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this entry.');
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <p data-field-notes-saved="true" className="mt-4 text-sm leading-relaxed text-violet-200" role="status">
        Saved to Field notes.{' '}
        <Link href="/journal" className="font-semibold text-gold-300 underline underline-offset-4">
          Open your Field notes
        </Link>
      </p>
    );
  }

  if (!open) {
    return (
      <div className="mt-4" data-field-notes-entry="true">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-11 text-sm font-semibold text-violet-200 underline underline-offset-4 hover:text-gold-300"
        >
          {existing ? 'Add a photo or note to Field notes' : 'Save to Field notes'}
        </button>
        <p className="text-xs leading-relaxed text-violet-300">
          Optional. Keep a photo and a note in your journal. Nothing is shared.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="Save to Field notes"
      data-field-notes-sheet="true"
      className="panel mt-4 space-y-4 p-4"
    >
      <div>
        <h3 className="font-display text-lg font-bold text-violet-100">Save to Field notes</h3>
        <p className="mt-1 text-xs leading-relaxed text-violet-300">
          A private note in your journal. It awards nothing by itself.
        </p>
      </div>

      {options.length > 1 ? (
        <label className="block">
          <span className="text-xs font-semibold text-violet-200">Plant</span>
          <select
            value={Math.min(choice, options.length - 1)}
            onChange={(e) => setChoice(Number(e.target.value))}
            className="mt-1 min-h-11 w-full rounded-lg border border-violet-600 bg-plum-700/70 px-3 text-sm text-violet-100"
          >
            {options.map((option, index) => {
              const entry = getCatalogueEntry(option.match.herbId!);
              return (
                <option key={option.scientificName} value={index}>
                  {entry?.commonName} ({option.scientificName})
                </option>
              );
            })}
          </select>
        </label>
      ) : (
        <p className="text-sm text-violet-100">
          <span className="font-semibold">{herb.commonName}</span>{' '}
          <span className="text-violet-300 italic">{candidate.scientificName}</span>
        </p>
      )}

      {photos.length > 0 && (
        <fieldset>
          <legend className="text-xs font-semibold text-violet-200">Photo to keep</legend>
          <p className="mt-1 text-xs leading-relaxed text-violet-300">
            One photo per entry. Saved copies are re-encoded and carry no camera location.
          </p>
          <div className="mt-2 space-y-2">
            {photos.map((_, index) => (
              <label
                key={index}
                className="flex min-h-11 items-center gap-3 rounded-lg border border-violet-600 bg-plum-700/50 p-2"
              >
                <input
                  type="radio"
                  name="field-note-photo"
                  checked={kept === index}
                  onChange={() => setKept(index)}
                  className="h-5 w-5 accent-gold-500"
                />
                <span
                  role="img"
                  aria-label={`Photo ${index + 1}`}
                  className="h-12 w-12 shrink-0 rounded bg-plum-900 bg-cover bg-center"
                  style={thumbs[index] ? { backgroundImage: `url(${thumbs[index]})` } : undefined}
                />
                <span className="text-sm text-violet-100">Photo {index + 1}</span>
              </label>
            ))}
            <label className="flex min-h-11 items-center gap-3 rounded-lg border border-violet-600 bg-plum-700/50 p-2">
              <input
                type="radio"
                name="field-note-photo"
                checked={kept === null}
                onChange={() => setKept(null)}
                className="h-5 w-5 accent-gold-500"
              />
              <span className="text-sm text-violet-100">No photo (note only)</span>
            </label>
          </div>
        </fieldset>
      )}

      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Date</span>
        <input
          type="date"
          value={date}
          max={localDateKey()}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-violet-600 bg-plum-700/70 px-3 text-sm text-violet-100"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Note (optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          maxLength={1000}
          className="mt-1 w-full rounded-lg border border-violet-600 bg-plum-700/70 p-3 text-sm text-violet-100"
        />
      </label>

      <div>
        <label className={`flex min-h-11 items-start gap-3 ${placeName ? '' : 'opacity-70'}`}>
          <input
            type="checkbox"
            checked={withPlace && Boolean(placeName)}
            disabled={!placeName}
            onChange={(e) => setWithPlace(e.target.checked)}
            className="mt-1 h-5 w-5 accent-gold-500"
          />
          <span>
            <span className="block text-sm font-semibold text-violet-100">Add approximate location</span>
            <span className="block text-xs leading-relaxed text-violet-300">
              {placeName
                ? `Adds only your home state (${placeName}). No GPS, no exact spot.`
                : 'Set your home area on your profile to use this. Nothing is added without it.'}
            </span>
          </span>
        </label>
      </div>

      {!counts && (
        <p className="text-xs leading-relaxed text-violet-300">
          This was identified without the in-app camera for every photo, so it is saved as a plain note. It does not
          count toward mastery.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-mystery-pink">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-11 rounded-full border border-violet-500 px-5 text-sm font-semibold text-violet-200 hover:bg-plum-600"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="min-h-11 rounded-full bg-gold-500 px-5 text-sm font-bold text-violet-deep hover:bg-gold-400 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save entry'}
        </button>
      </div>
    </section>
  );
}
