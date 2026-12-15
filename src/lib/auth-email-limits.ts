/**
 * HOW OFTEN PLANTDEX ASKS SUPABASE TO SEND AN AUTH EMAIL, AND HOW A REFUSAL IS WORDED.
 *
 * Everyday sign-in is email/password and sends nothing. Three things send mail: sign-up (the confirmation link), "Resend the link", and
 * "Forgot your password?". Supabase refuses a repeat to the same address inside a minute (`over_email_send_rate_limit`, "you can only request this
 * once every 60 seconds") and, separately, caps how many emails the whole project may send per hour. A client that retries on every tap burns that
 * shared budget and turns a good account into a support case, so the client keeps its own cooldown:
 *
 *  - ONE minute per address and per kind. Sign-up and resend both send the confirmation link, so they share one cooldown; the recovery email has its own.
 *  - It is remembered on the device (a timestamp and a hash of the address, never the address itself), so a reload or a relaunch does not reset it.
 *  - It is checked before any request, so two quick taps, two forms or a reload cannot send twice. The server stays the real limit; this only stops
 *    PlantDex asking again too soon.
 *  - A refusal from the server (429 / `over_email_send_rate_limit`) is worded as "wait", never as a failure of the account.
 *
 * Pure apart from the storage it is handed, so tests drive it with a fake.
 */
export type EmailKind = 'confirm' | 'recovery';

export const EMAIL_COOLDOWN_S = 60;
export const COOLDOWN_STORAGE_KEY = 'plantdex.auth-email-cooldown.v1';

export interface CooldownStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** FNV-1a, 32 bit: enough to key a cooldown without keeping the address. */
export function addressHash(email: string): string {
  let hash = 0x811c9dc5;
  for (const char of email.trim().toLowerCase()) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function read(storage: CooldownStorage | null): Record<string, number> {
  try {
    const raw = storage?.getItem(COOLDOWN_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
    return out;
  } catch {
    return {};
  }
}

/** Whole seconds left before this kind of email may be requested again for this address; 0 when it may be sent now. */
export function cooldownRemainingS(kind: EmailKind, email: string, now: number, storage: CooldownStorage | null): number {
  const at = read(storage)[`${kind}:${addressHash(email)}`];
  if (at === undefined) return 0;
  const left = Math.ceil((at + EMAIL_COOLDOWN_S * 1000 - now) / 1000);
  // A clock that moved backwards must not lock somebody out for longer than the cooldown itself.
  return left > EMAIL_COOLDOWN_S ? EMAIL_COOLDOWN_S : Math.max(0, left);
}

/** Record that a request of this kind went to the server for this address now. Old entries are dropped so the record stays tiny. */
export function startCooldown(kind: EmailKind, email: string, now: number, storage: CooldownStorage | null): void {
  const record = read(storage);
  for (const [key, at] of Object.entries(record)) if (now - at > EMAIL_COOLDOWN_S * 1000 * 5) delete record[key];
  record[`${kind}:${addressHash(email)}`] = now;
  try {
    storage?.setItem(COOLDOWN_STORAGE_KEY, JSON.stringify(record));
  } catch {
    /* a blocked store only loses the memory across a reload; the in-flight guard still stops double taps */
  }
}

export function browserCooldownStorage(): CooldownStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const WAIT_MESSAGE = (seconds: number): string =>
  `Please wait ${seconds} second${seconds === 1 ? '' : 's'} before asking for another email. If you already confirmed your address, you can sign in with your password: no email is needed.`;

export const RATE_LIMIT_MESSAGE =
  'Too many emails were requested just now. Wait a few minutes, then try again. If you already confirmed your address, sign in with your password: no email is needed.';

/** True for Supabase's own "too many emails" refusals, whichever wording or field carries it. */
export function isEmailRateLimit(error: { message?: string; code?: string; status?: number } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') return true;
  const message = (error.message ?? '').toLowerCase();
  return error.status === 429 || message.includes('rate limit') || message.includes('once every') || message.includes('too many requests');
}
