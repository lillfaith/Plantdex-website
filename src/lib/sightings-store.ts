'use client';

import { useCallback } from 'react';
import { useAuth } from '@/state/AuthProvider';
import {
  addSighting as addLocalSighting,
  removeSighting as removeLocalSighting,
  useSightingCounts as useLocalSightingCounts,
  useSightings as useLocalSightings,
  type NewSighting,
  type Sighting,
} from './sightings';
import { addRemoteSighting, removeRemoteSighting, useRemoteSightingCounts, useRemoteSightings } from './remote-sightings';

/**
 * Picks local (localStorage/IndexedDB) or remote (Supabase) sightings based on auth state.
 * Both underlying hooks are called unconditionally — rules of hooks — and only one
 * result is used; the unused side is idle (no network calls, no work) when not selected.
 */

export function useSightingCounts(): Record<string, number> {
  const { user } = useAuth();
  const local = useLocalSightingCounts();
  const remote = useRemoteSightingCounts(user?.id);
  return user ? remote : local;
}

export interface LogSightingInput extends Omit<NewSighting, 'photoId'> {
  photo?: File | null;
  /**
   * A deterministic id for an observation that has one (a scan). A repeat call with the same id returns the row
   * already written instead of a second row, so a double tap can never count twice.
   */
  id?: string;
}

export function useSightingsStore(herbId?: string): {
  sightings: Sighting[];
  addSighting: (input: LogSightingInput) => Promise<Sighting>;
  removeSighting: (id: string) => Promise<void>;
  /**
   * Re-write a row under the SAME id, to attach a photo or note to a sighting already written for this scan.
   * `sightings` has no update policy (a row is write-once, so a player cannot rewrite what mastery was derived from),
   * so this is delete-then-insert of ONE row: the count of sightings is unchanged, and if the insert fails the
   * original row is put back rather than leaving the journal one entry short.
   */
  replaceSighting: (previous: Sighting, input: LogSightingInput) => Promise<Sighting>;
} {
  const { user } = useAuth();
  const local = useLocalSightings(herbId);
  const remote = useRemoteSightings(user?.id, herbId);

  const addSighting = useCallback(
    async (input: LogSightingInput): Promise<Sighting> => {
      const { photo, id, ...rest } = input;
      if (user) return addRemoteSighting(user.id, { ...rest, photoFile: photo }, id);

      let photoId: string | undefined;
      if (photo) {
        try {
          const { savePhoto } = await import('./photo-store');
          photoId = await savePhoto(photo);
        } catch {
          // Losing the photo must not lose the note the player just wrote.
          photoId = undefined;
        }
      }
      return addLocalSighting({ ...rest, photoId }, id);
    },
    [user],
  );

  const removeSighting = useCallback(
    (id: string) => (user ? removeRemoteSighting(user.id, id) : removeLocalSighting(id)),
    [user],
  );

  const replaceSighting = useCallback(
    async (previous: Sighting, input: LogSightingInput): Promise<Sighting> => {
      await removeSighting(previous.id);
      try {
        return await addSighting({ ...input, id: previous.id });
      } catch (error) {
        // Put the original back (it never carried a photo that matters: the photo is what is being added).
        try {
          const restore: LogSightingInput = { ...previous };
          delete (restore as { photoId?: string }).photoId;
          delete (restore as { createdAt?: string }).createdAt;
          await addSighting(restore);
        } catch {
          // Nothing more can be done here; the original error is the one to report.
        }
        throw error;
      }
    },
    [addSighting, removeSighting],
  );

  return { sightings: user ? remote : local, addSighting, removeSighting, replaceSighting };
}
