/**
 * GARDEN NOTE BUBBLES: pure rules for which plant shows what, and where the bubble goes.
 *
 * The notes themselves are the existing "While you were away" events (same ids, same freshness, same read list); this module only decides presentation:
 *   - the NEWEST UNREAD note on the scene is shown as a small preview; every other unread note is an envelope marker; a read note shows nothing;
 *   - at most ONE note is open at a time; while one is open every other plant shows only an envelope;
 *   - a note that has been shown or opened stays a preview for the rest of the visit, so collapsing returns to the preview rather than hiding it.
 * It reads no clock and no storage, and imports nothing from the reward code.
 */
export interface NoteLike {
  id: string;
  herbId: string;
  at: number;
}

export type NoteMode = 'marker' | 'preview' | 'open';

/** Newest unread note among the given ones (latest event time; ties break on id so the choice is the same on every device). */
export function newestUnread<T extends NoteLike>(rows: readonly T[], read: readonly string[]): T | null {
  const unread = rows.filter((row) => !read.includes(row.id));
  unread.sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1));
  return unread[0] ?? null;
}

/** One marker per plant: if a plant somehow has two notes, the newest represents it. */
export function onePerPlant<T extends NoteLike>(rows: readonly T[]): T[] {
  const best = new Map<string, T>();
  for (const row of rows) {
    const held = best.get(row.herbId);
    if (!held || row.at > held.at || (row.at === held.at && row.id < held.id)) best.set(row.herbId, row);
  }
  return [...best.values()];
}

/** The mode of each note. `revealed` is the visit's set of notes already shown as a preview or opened. */
export function noteModes<T extends NoteLike>(
  rows: readonly T[],
  read: readonly string[],
  revealed: readonly string[],
  openId: string | null,
): Map<string, NoteMode> {
  const out = new Map<string, NoteMode>();
  for (const row of rows) {
    if (row.id === openId) out.set(row.id, 'open');
    // While one note is open every other plant collapses to an envelope, so the open note is the only thing asking for attention.
    else if (openId !== null) out.set(row.id, 'marker');
    else if (revealed.includes(row.id)) out.set(row.id, 'preview');
    else if (!read.includes(row.id)) out.set(row.id, 'marker');
  }
  return out;
}

/** The visit's first preview: the latest note, added once and kept. Returns the same array when nothing changes. */
export function seedRevealed<T extends NoteLike>(rows: readonly T[], _read: readonly string[], revealed: readonly string[]): readonly string[] {
  if (revealed.length > 0) return revealed;
  // The LATEST note is the preview whether or not it has been read, so reopening shows the same bubble; other unread notes are envelopes.
  const first = newestUnread(rows, []);
  return first ? [first.id] : revealed;
}

export interface BubblePlacement {
  /** Bubble's left edge, in px from the scene's left edge. */
  left: number;
  /** Tail centre, in px from the bubble's left edge (always inside the bubble, pointing at the sprite). */
  tail: number;
  /** True when there is no room above the sprite, so the bubble goes below it. */
  below: boolean;
}

/** Keep a bubble of `width` inside the scene (with `margin`) while the tail keeps pointing at `anchorX`; flip below when the room above is too small. */
export function placeBubble(anchorX: number, width: number, sceneWidth: number, roomAbove: number, needed: number, margin = 8): BubblePlacement {
  const w = Math.min(width, Math.max(0, sceneWidth - margin * 2));
  const left = Math.min(Math.max(anchorX - w / 2, margin), Math.max(margin, sceneWidth - margin - w));
  const tail = Math.min(Math.max(anchorX - left, 14), Math.max(14, w - 14));
  return { left, tail, below: roomAbove < needed };
}

/** How long ago a note arrived: "5m ago", "3h ago", "3d ago". Under a minute reads as "1m ago"; a future time (clock change) reads the same. */
export function agoLabel(at: number, now: number): string {
  const minutes = Math.max(1, Math.floor((now - at) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
