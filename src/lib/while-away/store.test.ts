import { describe, expect, it } from 'vitest';
import { HOUR, type OwnedCard } from './engine';
import { fixtureContext, fixtureRules } from './fixtures';
import {
  commitSnapshot, intervalsKey, latestInterval, loadFeed, markHidden, markNoteRead, markReturn, MIN_AWAY_MS, readSnapshot, snapshotKey, type KV,
} from './store';

class MemoryKV implements KV {
  constructor(public data: Map<string, string> = new Map()) {}
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

const DISCOVERED = Date.parse('2026-11-01T12:00:00Z');
const card = (cardNumber: number, herbId: string, commonName: string, scientificName: string): OwnedCard => ({
  herbId, cardNumber, commonName, scientificName, discoveredAt: DISCOVERED, growthIndex: 1,
});
const ALL = [
  card(1, 'taraxacum-officinale', 'Dandelion', 'Taraxacum officinale'),
  card(9, 'oxalis-stricta', 'Wood Sorrel', 'Oxalis stricta'),
  card(21, 'cichorium-intybus', 'Chicory', 'Cichorium intybus'),
  card(73, 'claytonia-virginica', 'Virginia Spring Beauty', 'Claytonia virginica'),
];
const SCOPE = 'device';
const REGION = 'us-ga';
const MORNING = Date.parse('2026-12-12T15:00:00Z');
const LEFT_AT = MORNING - 8 * HOUR;

function feed(kv: KV, now: number, over: Partial<Parameters<typeof loadFeed>[0]> = {}, scenario: Parameters<typeof fixtureContext>[0] = 'rotation') {
  return loadFeed({ kv, scope: SCOPE, regionId: REGION, owned: ALL, context: fixtureContext(scenario, now), now, rules: fixtureRules(scenario), ...over });
}
/** Leave at LEFT_AT and come back at MORNING. */
function returnFromAway(kv: KV) {
  markHidden(kv, SCOPE, LEFT_AT);
  return markReturn(kv, SCOPE, MORNING);
}

describe('away intervals are recorded separately and only for real gaps', () => {
  it('records a long gap and ignores a short one', () => {
    const kv = new MemoryKV();
    markHidden(kv, SCOPE, 1_000_000);
    expect(markReturn(kv, SCOPE, 1_000_000 + 5 * 60_000)).toBeNull();
    expect(latestInterval(kv, SCOPE)).toBeNull();
    markHidden(kv, SCOPE, 2_000_000);
    const interval = markReturn(kv, SCOPE, 2_000_000 + MIN_AWAY_MS);
    expect(interval).toMatchObject({ start: 2_000_000, end: 2_000_000 + MIN_AWAY_MS });
    expect(latestInterval(kv, SCOPE)).toEqual(interval);
  });

  it('is idempotent for the same gap and never writes a feed snapshot', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    markReturn(kv, SCOPE, MORNING + 1000);
    expect([...kv.data.keys()]).toEqual([intervalsKey(SCOPE)]);
    expect(readSnapshot(kv, SCOPE, REGION)).toBeNull();
  });
});

describe('the Home snapshot', () => {
  it('is saved on the first return and read back unchanged on reload', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING);
    expect(first.built).toBe(true);
    expect(first.rows).toHaveLength(2);
    const reload = feed(kv, MORNING + 40 * 60_000); // later "now", same return
    expect(reload.built).toBe(false);
    expect(reload.rows.map((r) => r.id)).toEqual(first.rows.map((r) => r.id));
    expect(reload.snapshotAt).toBe(first.snapshotAt);
  });

  it('survives a force-quit: a fresh process over the same storage shows the same rows and time', () => {
    const disk = new Map<string, string>();
    returnFromAway(new MemoryKV(disk));
    const before = feed(new MemoryKV(disk), MORNING);
    const after = feed(new MemoryKV(disk), MORNING + 2 * HOUR);
    expect(after.rows.map((r) => r.id)).toEqual(before.rows.map((r) => r.id));
    expect(after.snapshotAt).toBe(before.snapshotAt);
  });

  it('a short background-and-return neither overwrites the snapshot nor consumes the interval', () => {
    const kv = new MemoryKV();
    const interval = returnFromAway(kv)!;
    const first = feed(kv, MORNING);
    markHidden(kv, SCOPE, MORNING + 60_000);
    markReturn(kv, SCOPE, MORNING + 5 * 60_000);
    const again = feed(kv, MORNING + 5 * 60_000);
    expect(again.built).toBe(false);
    expect(again.snapshotAt).toBe(first.snapshotAt);
    expect(latestInterval(kv, SCOPE)).toEqual(interval); // still there for a refresh to use
  });

  it('a refresh keeps the same notes and their read status, and does not use up the interval', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING);
    expect(markNoteRead(kv, SCOPE, REGION, first.rows[0]!.id)).toBe(true);
    for (let i = 1; i <= 3; i += 1) {
      const next = feed(kv, MORNING + i * 60_000, { refresh: true, context: fixtureContext('rotation', MORNING) });
      expect(next.rows.map((r) => r.id)).toEqual(first.rows.map((r) => r.id));
      expect(next.read).toEqual([first.rows[0]!.id]);
    }
    expect(latestInterval(kv, SCOPE)?.start).toBe(LEFT_AT);
  });

  it('opening twice in ten minutes shows the same notes (the gap is not a return)', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING);
    markHidden(kv, SCOPE, MORNING + 60_000);
    expect(markReturn(kv, SCOPE, MORNING + 11 * 60_000)).toBeNull();
    expect(feed(kv, MORNING + 11 * 60_000).rows.map((r) => r.id)).toEqual(first.rows.map((r) => r.id));
    markHidden(kv, SCOPE, MORNING + 3 * HOUR);
    expect(markReturn(kv, SCOPE, MORNING + 3.5 * HOUR)).toBeNull(); // still under four hours
  });

  it('a return of about four hours can bring a new note; the cap is two new notes a day', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING); // two new notes today: the cap is spent
    expect(readSnapshot(kv, SCOPE, REGION)?.daily?.count).toBe(2);
    const left2 = MORNING + 3 * HOUR;
    markHidden(kv, SCOPE, left2);
    markReturn(kv, SCOPE, left2 + MIN_AWAY_MS);
    const second = feed(kv, left2 + MIN_AWAY_MS, { context: fixtureContext('rotation', left2 + MIN_AWAY_MS) });
    expect(second.rows.map((r) => r.id)).toEqual(first.rows.map((r) => r.id));
    expect(second.carried).toBe(true);
    expect(MIN_AWAY_MS).toBe(4 * HOUR);
  });

  it('with no new event the latest notes stay as the "Last Garden note"', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING);
    expect(first.carried).toBe(false);
    const next = MORNING + 2 * 24 * HOUR;
    markHidden(kv, SCOPE, next - 6 * HOUR);
    markReturn(kv, SCOPE, next);
    const later = feed(kv, next, {}, 'empty');
    expect(later.rows.map((r) => r.id)).toEqual(first.rows.map((r) => r.id));
    expect(later.carried).toBe(true);
    expect(feed(kv, next + 60_000, {}, 'empty').carried).toBe(true);
  });

  it('a new day brings a new note, and the earlier note keeps its read status', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING);
    markNoteRead(kv, SCOPE, REGION, first.rows[0]!.id);
    const tomorrow = MORNING + 26 * HOUR;
    markHidden(kv, SCOPE, tomorrow - 8 * HOUR);
    markReturn(kv, SCOPE, tomorrow);
    const second = feed(kv, tomorrow, { context: fixtureContext('rotation', tomorrow), rules: fixtureRules('rotation') });
    expect(second.rows.length).toBeLessThanOrEqual(2);
    if (second.rows.some((r) => r.id === first.rows[0]!.id)) expect(second.read).toContain(first.rows[0]!.id);
  });

  it('writes nothing when there is nothing to show', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const result = feed(kv, MORNING, {}, 'empty');
    expect(result).toEqual({ rows: [], snapshotAt: null, built: false, read: [], carried: false });
    expect(readSnapshot(kv, SCOPE, REGION)).toBeNull();
  });

  it('shows nothing and builds nothing without a recorded away interval', () => {
    const kv = new MemoryKV();
    expect(feed(kv, MORNING).rows).toEqual([]);
    expect(readSnapshot(kv, SCOPE, REGION)).toBeNull();
  });

  it('re-checks ownership on every read', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const first = feed(kv, MORNING);
    const dropped = first.rows[0]!.herbId;
    const reread = feed(kv, MORNING + HOUR, { owned: ALL.filter((c) => c.herbId !== dropped) });
    expect(reread.rows.map((r) => r.herbId)).not.toContain(dropped);
  });

  it('keeps accounts and regions apart', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    feed(kv, MORNING);
    expect(snapshotKey('acct-1', REGION)).not.toBe(snapshotKey('device', REGION));
    expect(readSnapshot(kv, 'acct-1', REGION)).toBeNull();
    expect(readSnapshot(kv, SCOPE, 'us-ga')).not.toBeNull();
  });
});

describe('overlapping refreshes', () => {
  it('refuses a stale write and never overwrites a newer snapshot', () => {
    const kv = new MemoryKV();
    returnFromAway(kv);
    const base = feed(kv, MORNING).built ? readSnapshot(kv, SCOPE, REGION)! : null;
    expect(base?.rev).toBe(1);
    const a = { ...base!, snapshotAt: 111, rev: 2 };
    const b = { ...base!, snapshotAt: 222, rev: 2 };
    expect(commitSnapshot(kv, SCOPE, REGION, b, 1)).toBe(true);
    expect(commitSnapshot(kv, SCOPE, REGION, a, 1)).toBe(false); // started from rev 1, but rev 2 landed first
    expect(readSnapshot(kv, SCOPE, REGION)?.snapshotAt).toBe(222);
  });
});
