import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  approximateLocationLabel,
  buildFieldNote,
  countsTowardMastery,
  defaultKeptPhoto,
  fieldNoteId,
} from './field-notes-save';
import { reconcileMastery } from './herbdex-reducer';
import { emptyState } from './herbdex-state';
import { matchScientificName } from './plant-match';
import type { ScanCandidate } from './plant-match';
import { countCountableSightings, isLookupOnly } from './sighting-dates';
import { getAllSightings, addSighting, removeSighting } from './sightings';

const HERB = 'taraxacum-officinale';
const candidate: ScanCandidate = {
  scientificName: 'Taraxacum officinale',
  score: 0.8,
  match: matchScientificName('Taraxacum officinale'),
};
const draft = (over: Partial<Parameters<typeof buildFieldNote>[0]> = {}) => ({
  herbId: HERB,
  candidate,
  provider: 'plantnet',
  date: '2026-12-01',
  notes: '',
  region: null,
  photo: null,
  channel: 'collect' as const,
  ...over,
});
/** A player who has discovered and learned the card, so a sighting is the only thing between them and mastery. */
const learned = () => ({ ...emptyState(), discoveries: { [HERB]: 'a' }, learned: { [HERB]: 'b' } });

function stubStorage(): void {
  const store = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  });
}

describe('Save to Field notes: what it writes', () => {
  it('prefills the plant from the chosen candidate with the same observed-taxon fields the confirm path stores', () => {
    const note = buildFieldNote(draft(), 'obs1');
    expect(note.herbId).toBe(HERB);
    expect(note.observedTaxonProviderName).toBe('Taraxacum officinale');
    expect(note.observedTaxonKey).toBeTruthy();
    expect(note.eligibility).toBe(candidate.match.eligibility);
    expect(note.identificationProvider).toBe('plantnet');
    expect(note.date).toBe('2026-12-01');
  });

  it('puts a place on the entry only when one is passed, and only a state name, never a coordinate', () => {
    expect(buildFieldNote(draft(), 'o').region).toBeUndefined();
    expect(buildFieldNote(draft({ region: 'Georgia' }), 'o').region).toBe('Georgia');
    expect(approximateLocationLabel({ state: 'GA' })).toBe('Georgia');
    expect(approximateLocationLabel(null)).toBeNull();
    const keys = Object.keys(buildFieldNote(draft({ region: 'Georgia' }), 'o'));
    expect(keys.filter((k) => /lat|lon|coord|gps|point/i.test(k))).toEqual([]);
  });

  it('defaults to keeping the first photograph, and a note-only save keeps none', () => {
    const files = [{ file: new File(['a'], 'a.jpg') }, { file: new File(['b'], 'b.jpg') }];
    expect(defaultKeptPhoto(files)).toBe(0);
    expect(defaultKeptPhoto([])).toBeNull();
    expect(buildFieldNote(draft({ photo: null }), 'o').photo).toBeNull();
    expect(buildFieldNote(draft({ photo: files[1]!.file }), 'o').photo).toBe(files[1]!.file);
  });

  it('derives one id per observation, so the same scan is always the same row', () => {
    expect(fieldNoteId('abc-123')).toBe(fieldNoteId('abc-123'));
    expect(fieldNoteId('abc-123')).not.toBe(fieldNoteId('abc-124'));
    expect(buildFieldNote(draft(), 'abc-123').id).toBe(fieldNoteId('abc-123'));
  });
});

describe('Save to Field notes: mastery', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('a library or lookup scan saved to the journal does not advance mastery', () => {
    for (const channel of ['lookup', 'unspecified'] as const) {
      const note = buildFieldNote(draft({ channel }), 'obs');
      expect(countsTowardMastery(channel)).toBe(false);
      expect(isLookupOnly(note.identificationProvider)).toBe(true);
      const counts = countCountableSightings([{ herbId: note.herbId, date: note.date, identificationProvider: note.identificationProvider }]);
      expect(counts[HERB]).toBeUndefined();
      expect(reconcileMastery(learned(), counts).state.mastered[HERB]).toBeUndefined();
    }
  });

  it('a qualifying camera sighting advances mastery', () => {
    const note = buildFieldNote(draft({ channel: 'collect' }), 'obs');
    expect(isLookupOnly(note.identificationProvider)).toBe(false);
    const counts = countCountableSightings([{ herbId: note.herbId, date: note.date, identificationProvider: note.identificationProvider }]);
    expect(reconcileMastery(learned(), counts).state.mastered[HERB]).toBeDefined();
  });

  it('saving the same scan twice writes one sighting, so it counts once', () => {
    stubStorage();
    const note = buildFieldNote(draft({ channel: 'collect' }), 'obs-twice');
    const { id, ...row } = { ...note, photo: undefined };
    const first = addSighting(row, id);
    const second = addSighting(row, id);
    expect(second).toBe(first);
    expect(getAllSightings().filter((s) => s.id === fieldNoteId('obs-twice'))).toHaveLength(1);
    expect(countCountableSightings(getAllSightings())[HERB]).toBe(1);
  });

  it('deleting the sighting afterwards does not take mastery back', async () => {
    stubStorage();
    const note = buildFieldNote(draft({ channel: 'collect' }), 'obs-del');
    const { id, ...row } = { ...note, photo: undefined };
    const saved = addSighting(row, id);
    const mastered = reconcileMastery(learned(), countCountableSightings(getAllSightings())).state;
    expect(mastered.mastered[HERB]).toBeDefined();
    await removeSighting(saved.id);
    expect(reconcileMastery(mastered, countCountableSightings(getAllSightings())).state.mastered[HERB]).toBe(
      mastered.mastered[HERB],
    );
  });
});

describe('Save to Field notes: the component', () => {
  const SRC = readFileSync('src/components/scan/SaveToFieldNotes.tsx', 'utf8');
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('writes through the sightings facade and never a store or the photo store directly', () => {
    expect(code).toContain("from '@/lib/sightings-store'");
    expect(code).not.toMatch(/from '@\/lib\/(sightings|remote-sightings|photo-store)'/);
  });

  it('never reads GPS', () => {
    expect(code).not.toMatch(/geolocation|getCurrentPosition|watchPosition/);
  });

  it('starts with location off, and disables the toggle without a home area', () => {
    expect(code).toMatch(/useState\(false\)/);
    expect(code).toMatch(/disabled=\{!placeName\}/);
    expect(code).toContain('Add approximate location');
    expect(code).toContain('Set your home area on your profile');
  });

  it('lets the player deselect every photograph', () => {
    expect(code).toContain('No photo (note only)');
  });
});
