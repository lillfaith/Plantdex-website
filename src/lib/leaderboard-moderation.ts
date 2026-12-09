/**
 * FIELD BOARD MODERATION, client half (App Store guideline 1.2). Pure; storage is injected.
 *
 * REPORT: a player may report another player's NAME with one reason from `REPORT_REASONS`. The reasons are repeated
 * as a CHECK constraint in migration 0024; `leaderboard-moderation.test.ts` holds the two equal.
 *
 * BLOCK: LOCAL ONLY. A block hides that player's row on THIS DEVICE for THIS ACCOUNT and nothing else - it is not sent
 * to the server, is not a report, does not follow the player to another device, and the other player is never told.
 * The page says so where the button is. It is keyed by the opaque `handle` the standings return, which is one-way and
 * is not a user id, so what is stored locally identifies nobody. Cleared by account deletion's `plantdex.` sweep.
 */
export const REPORT_REASONS = [
  { id: 'offensive', label: 'Offensive or vulgar' },
  { id: 'hateful', label: 'Hateful or discriminatory' },
  { id: 'sexual', label: 'Sexual' },
  { id: 'harassment', label: 'Harassing a person' },
  { id: 'personal_info', label: 'Shows personal information' },
  { id: 'impersonation', label: 'Pretends to be someone else' },
  { id: 'other', label: 'Something else' },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]['id'];

export const BLOCKS_KEY_PREFIX = 'plantdex.board-blocks.v1';

export interface BlockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const key = (scope: string) => `${BLOCKS_KEY_PREFIX}:${scope}`;
/** A handle is 24 lower-case hex characters; anything else in storage is ignored. */
const isHandle = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{24}$/.test(value);

export function readBlocked(storage: BlockStorage | null, scope: string): string[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key(scope)) ?? '[]');
    return Array.isArray(parsed) ? [...new Set(parsed.filter(isHandle))] : [];
  } catch {
    return [];
  }
}

/** Returns the new list. A blocked store or a bad handle changes nothing. */
export function blockHandle(storage: BlockStorage | null, scope: string, handle: string): string[] {
  const current = readBlocked(storage, scope);
  if (!isHandle(handle) || current.includes(handle) || !storage) return current;
  const next = [...current, handle];
  try {
    storage.setItem(key(scope), JSON.stringify(next));
  } catch {
    return current;
  }
  return next;
}

export function unblockHandle(storage: BlockStorage | null, scope: string, handle: string): string[] {
  const current = readBlocked(storage, scope);
  const next = current.filter((h) => h !== handle);
  if (!storage || next.length === current.length) return current;
  try {
    storage.setItem(key(scope), JSON.stringify(next));
  } catch {
    return current;
  }
  return next;
}

/** Rows to show: blocked players are hidden, and the viewer's own row never is. */
export function withoutBlocked<T extends { handle?: string | null; isSelf: boolean }>(rows: readonly T[], blocked: readonly string[]): T[] {
  if (blocked.length === 0) return [...rows];
  const set = new Set(blocked);
  return rows.filter((row) => row.isSelf || !row.handle || !set.has(row.handle));
}

export const REPORT_OUTCOME_MESSAGE = {
  reported: 'Thanks. Your report was sent for review. You can also block this player to hide them on this device.',
  already_reported: 'You already reported this player today. Thank you.',
  not_found: 'That player is no longer listed.',
  self: 'You cannot report your own name.',
  limit: 'You have reached today’s report limit. Please try again tomorrow.',
  not_signed_in: 'Sign in to report a name.',
  error: 'The report could not be sent. Please check your connection and try again.',
} as const;
