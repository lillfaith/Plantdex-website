import { CONTENT_VERSION } from './rules';
import { eligibleEvents, pickFeed, type AwayContext, type AwayEvent, type AwayInterval, type OwnedCard } from './engine';

/**
 * WHERE THE HOME FEED LIVES BETWEEN OPENINGS.
 *
 * Two records, deliberately separate, both local to the device and both under the `plantdex.`
 * prefix so account deletion already sweeps them:
 *  - AWAY INTERVALS: when the app was last active and the gaps it was away for. Recording a gap
 *    never changes what is on screen.
 *  - THE FEED SNAPSHOT: the rows shown, when they were saved and which events have been seen. It is
 *    keyed by account, region and content version.
 *
 * The rules that make this safe to reopen all day:
 *  1. A snapshot is built once per return (per away interval) and then only an explicit refresh
 *     replaces it. Reopening, foregrounding and route changes read it back unchanged.
 *  2. The latest interval is never "used up": refresh reads it again, so a snapshot built from it
 *     does not stop the player refreshing from the same return.
 *  3. A refresh result is written only if nobody wrote since it began (compare-and-set on `rev`).
 *  4. Rows are re-checked against what the player owns on every read.
 */

export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** A gap shorter than this is not a "return": switching apps for a minute must not rebuild the feed. */
export const MIN_AWAY_MS = 30 * 60_000;
const MAX_INTERVALS = 10;

export interface Snapshot {
  rows: AwayEvent[];
  snapshotAt: number;
  seen: string[];
  /** Start of the away interval the snapshot was built from. */
  intervalStart: number;
  rev: number;
  /** Ids of the notes the player has OPENED (in the Garden or on Home). Optional: a snapshot written before it existed simply has none read. */
  read?: string[];
}

interface IntervalRecord {
  lastActiveAt: number | null;
  intervals: AwayInterval[];
}

export const snapshotKey = (scope: string, regionId: string | null) =>
  `plantdex.while-away.v1:${scope}:${regionId ?? 'none'}:${CONTENT_VERSION}`;
export const intervalsKey = (scope: string) => `plantdex.while-away-intervals.v1:${scope}`;

function readJson<T>(kv: KV, key: string): T | null {
  try {
    const raw = kv.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(kv: KV, key: string, value: unknown): void {
  try {
    kv.setItem(key, JSON.stringify(value));
  } catch {
    /* a blocked or full store only loses persistence; the feed still works for this session */
  }
}

// ---- away intervals -------------------------------------------------------------------------

export function readIntervals(kv: KV, scope: string): IntervalRecord {
  const stored = readJson<IntervalRecord>(kv, intervalsKey(scope));
  if (!stored || !Array.isArray(stored.intervals)) return { lastActiveAt: null, intervals: [] };
  return { lastActiveAt: typeof stored.lastActiveAt === 'number' ? stored.lastActiveAt : null, intervals: stored.intervals };
}

/** The app is going to the background (or closing): remember when it was last active. */
export function markHidden(kv: KV, scope: string, now: number): void {
  const record = readIntervals(kv, scope);
  writeJson(kv, intervalsKey(scope), { ...record, lastActiveAt: now });
}

/**
 * The app is active again. A gap of at least MIN_AWAY_MS becomes an away interval; a shorter one is
 * ignored. Returns the interval that was just recorded, or null. Idempotent for repeated calls at
 * the same instant.
 */
export function markReturn(kv: KV, scope: string, now: number): AwayInterval | null {
  const record = readIntervals(kv, scope);
  const last = record.lastActiveAt;
  let recorded: AwayInterval | null = null;
  const intervals = [...record.intervals];
  if (last !== null && now - last >= MIN_AWAY_MS && !intervals.some((i) => i.start === last)) {
    recorded = { id: String(last), start: last, end: now };
    intervals.push(recorded);
  }
  writeJson(kv, intervalsKey(scope), { lastActiveAt: now, intervals: intervals.slice(-MAX_INTERVALS) });
  return recorded;
}

export function latestInterval(kv: KV, scope: string): AwayInterval | null {
  const { intervals } = readIntervals(kv, scope);
  return intervals.length ? intervals[intervals.length - 1]! : null;
}

// ---- feed snapshot --------------------------------------------------------------------------

export function readSnapshot(kv: KV, scope: string, regionId: string | null): Snapshot | null {
  const stored = readJson<Snapshot>(kv, snapshotKey(scope, regionId));
  return stored && Array.isArray(stored.rows) && typeof stored.snapshotAt === 'number' ? stored : null;
}

/** Compare-and-set: refuses when another write landed after `expectedRev` was read. */
export function commitSnapshot(kv: KV, scope: string, regionId: string | null, next: Snapshot, expectedRev: number): boolean {
  const current = readSnapshot(kv, scope, regionId);
  if ((current?.rev ?? 0) !== expectedRev) return false;
  writeJson(kv, snapshotKey(scope, regionId), next);
  return true;
}

export interface FeedInput {
  kv: KV;
  scope: string;
  regionId: string | null;
  owned: readonly OwnedCard[];
  context: AwayContext | null;
  now: number;
  refresh?: boolean;
  basis?: 'fixture' | 'live';
  rules?: Parameters<typeof eligibleEvents>[0]['rules'];
}

export interface FeedResult {
  rows: AwayEvent[];
  snapshotAt: number | null;
  /** True when this call wrote a new snapshot. */
  built: boolean;
  /** Ids of the notes already opened; every surface that shows a note reads this one list. */
  read: string[];
}

/** Keep only rows whose card the player still owns (access is re-checked on every read). */
function stillOwned(rows: readonly AwayEvent[], owned: readonly OwnedCard[]): AwayEvent[] {
  return rows.filter((row) => owned.some((card) => card.herbId === row.herbId));
}

/**
 * Read the feed for this return. Builds and saves a snapshot only when there is none for the latest
 * away interval; an explicit `refresh` always rebuilds (rotating unseen events in first).
 */
export function loadFeed(input: FeedInput): FeedResult {
  const { kv, scope, regionId, owned, context, now, refresh = false, basis, rules } = input;
  const snapshot = readSnapshot(kv, scope, regionId);
  const interval = latestInterval(kv, scope);

  const isNewReturn = Boolean(interval && (!snapshot || interval.start > snapshot.intervalStart));
  if (snapshot && !refresh && !isNewReturn) {
    return { rows: stillOwned(snapshot.rows, owned), snapshotAt: snapshot.snapshotAt, built: false, read: snapshot.read ?? [] };
  }
  if (!interval) return { rows: [], snapshotAt: snapshot?.snapshotAt ?? null, built: false, read: snapshot?.read ?? [] };

  const eligible = eligibleEvents({ owned, interval, context, now, basis, rules });
  const previouslySeen = snapshot?.seen ?? [];
  const pick = pickFeed(eligible, previouslySeen, refresh && !isNewReturn);
  if (pick.rows.length === 0 && !snapshot) return { rows: [], snapshotAt: null, built: false, read: [] };

  // A note stays read across a refresh for as long as it is still in the feed (event ids are stable).
  const keptRead = (snapshot?.read ?? []).filter((id) => pick.rows.some((row) => row.id === id));
  const next: Snapshot = { rows: pick.rows, snapshotAt: now, seen: pick.seen, intervalStart: interval.start, rev: (snapshot?.rev ?? 0) + 1, read: keptRead };
  const committed = commitSnapshot(kv, scope, regionId, next, snapshot?.rev ?? 0);
  if (!committed) {
    // Somebody else wrote while we were computing: show what is stored, never overwrite it.
    const latest = readSnapshot(kv, scope, regionId);
    return { rows: stillOwned(latest?.rows ?? [], owned), snapshotAt: latest?.snapshotAt ?? null, built: false, read: latest?.read ?? [] };
  }
  return { rows: stillOwned(next.rows, owned), snapshotAt: now, built: true, read: keptRead };
}

/**
 * Record that a note was opened. It changes nothing else in the snapshot (same rows, same time, same `seen`), only adds the id to `read`, and returns true when it wrote. Idempotent: a note already read,
 * or one that is not in the current snapshot, writes nothing. Compare-and-set like every other write here.
 */
export function markNoteRead(kv: KV, scope: string, regionId: string | null, id: string): boolean {
  const snapshot = readSnapshot(kv, scope, regionId);
  if (!snapshot || !snapshot.rows.some((row) => row.id === id) || (snapshot.read ?? []).includes(id)) return false;
  return commitSnapshot(kv, scope, regionId, { ...snapshot, read: [...(snapshot.read ?? []), id], rev: snapshot.rev + 1 }, snapshot.rev);
}
