import { CONTENT_VERSION } from './rules';
import { compareEvents, eligibleEvents, type AwayContext, type AwayEvent, type AwayInterval, type OwnedCard } from './engine';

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

/**
 * A gap shorter than this is not a "return": opening the app twice in ten minutes, or after lunch, shows the same notes. About two hours (owner decision 2026-12-16, was four) is long enough for the sky to
 * have genuinely changed (rain started, dusk arrived).
 */
export const MIN_AWAY_MS = 2 * 60 * 60_000;
/** The feed shows the latest one or two notes, never an inbox. */
export const NOTE_LIMIT = 2;
/** At most this many NEW notes arrive per local day (a first version to tune in TEST). */
export const NEW_NOTES_PER_DAY = 2;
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
  /** How many new notes have arrived today (local day), for the daily cap. */
  daily?: { day: string; count: number };
  /** True when the last build found nothing new, so the rows are the previous latest note(s): the surfaces call it "Last Garden note". */
  carried?: boolean;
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
  /** The rows are the previous latest note(s), because nothing new has happened. Shown as "Last Garden note". */
  carried: boolean;
}

export function localDay(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Keep only rows whose card the player still owns (access is re-checked on every read). */
function stillOwned(rows: readonly AwayEvent[], owned: readonly OwnedCard[]): AwayEvent[] {
  return rows.filter((row) => owned.some((card) => card.herbId === row.herbId));
}

/**
 * Read the feed. THE CADENCE:
 *  - Reopening (or refreshing) shows the SAME one or two notes, with their read state kept. A refresh never turns a note unread and never rotates in older ones.
 *  - After a return of about two hours, a new snapshot is considered: events the player has not been shown before are NEW, and at most NEW_NOTES_PER_DAY new notes arrive per local day.
 *    New notes come first and the latest previous note fills a second slot, up to NOTE_LIMIT.
 *  - When nothing new happened (or the day's cap is spent) the previous latest note(s) stay, marked `carried`, and surface as "Last Garden note".
 * A snapshot is written only when something changed, and only if nobody wrote since it began.
 */
export function loadFeed(input: FeedInput): FeedResult {
  const { kv, scope, regionId, owned, context, now, refresh = false, basis, rules } = input;
  const snapshot = readSnapshot(kv, scope, regionId);
  const interval = latestInterval(kv, scope);
  const carriedFlag = snapshot?.carried ?? false;

  const isNewReturn = Boolean(interval && (!snapshot || interval.start > snapshot.intervalStart));
  if (snapshot && !refresh && !isNewReturn) {
    return { rows: stillOwned(snapshot.rows, owned), snapshotAt: snapshot.snapshotAt, built: false, read: snapshot.read ?? [], carried: carriedFlag };
  }
  if (!interval) return { rows: stillOwned(snapshot?.rows ?? [], owned), snapshotAt: snapshot?.snapshotAt ?? null, built: false, read: snapshot?.read ?? [], carried: carriedFlag };

  const eligible = eligibleEvents({ owned, interval, context, now, basis, rules });
  const seen = snapshot?.seen ?? [];
  const day = localDay(now);
  const used = snapshot?.daily?.day === day ? snapshot.daily.count : 0;
  const room = Math.max(0, Math.min(NOTE_LIMIT, NEW_NOTES_PER_DAY - used));
  const newOnes = eligible.filter((event) => !seen.includes(event.id)).sort(compareEvents).slice(0, room);
  const previous = stillOwned(snapshot?.rows ?? [], owned).filter((row) => !newOnes.some((n) => n.id === row.id));
  const rows = [...newOnes, ...previous].sort(compareEvents).slice(0, NOTE_LIMIT);
  if (rows.length === 0 && !snapshot) return { rows: [], snapshotAt: null, built: false, read: [], carried: false };

  const carried = newOnes.length === 0;
  const unchanged = snapshot && carried && !isNewReturn && rows.length === snapshot.rows.length && rows.every((r, i) => r.id === snapshot.rows[i]!.id);
  if (unchanged) return { rows: stillOwned(snapshot.rows, owned), snapshotAt: snapshot.snapshotAt, built: false, read: snapshot.read ?? [], carried: snapshot.carried ?? false };

  // A note stays read for as long as it is in the feed (event ids are stable).
  const keptRead = (snapshot?.read ?? []).filter((id) => rows.some((row) => row.id === id));
  const next: Snapshot = {
    rows,
    snapshotAt: now,
    seen: [...new Set([...seen, ...rows.map((r) => r.id)])].slice(-200),
    intervalStart: interval.start,
    rev: (snapshot?.rev ?? 0) + 1,
    read: keptRead,
    daily: { day, count: used + newOnes.length },
    carried,
  };
  const committed = commitSnapshot(kv, scope, regionId, next, snapshot?.rev ?? 0);
  if (!committed) {
    // Somebody else wrote while we were computing: show what is stored, never overwrite it.
    const latest = readSnapshot(kv, scope, regionId);
    return { rows: stillOwned(latest?.rows ?? [], owned), snapshotAt: latest?.snapshotAt ?? null, built: false, read: latest?.read ?? [], carried: latest?.carried ?? false };
  }
  return { rows: stillOwned(next.rows, owned), snapshotAt: now, built: true, read: keptRead, carried };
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
