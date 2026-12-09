import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatCountdown, formatCountdownShort, parseCardOfTheDay } from './coins';
import { shouldClaim, shouldClaimRepeat } from './scan-receipt';

const sql = readFileSync('supabase/migrations/0022_coins_card_of_the_day.sql', 'utf8');
const code = sql.replace(/^--.*$/gm, '');

describe('0022 coins schema', () => {
  it('has no client write path to the ledger and no stored balance', () => {
    expect(code).not.toMatch(/create policy[^;]*coin_ledger[^;]*for (insert|update|delete|all)/i);
    expect(code).toMatch(/grant select on table public\.coin_ledger to authenticated/);
    expect(code).not.toMatch(/grant (insert|update|delete)[^;]*coin_ledger/i);
    expect(code).not.toMatch(/balance\s+(integer|bigint|numeric)/i);
  });
  it('is idempotent per (user, reason, ref)', () => {
    expect(code).toMatch(/unique \(user_id, reason, ref\)/);
    expect(code).toMatch(/on conflict \(user_id, reason, ref\) do nothing/);
  });
  it('excludes Field Cards and ships the payout switch OFF', () => {
    expect(code).toMatch(/collection_id <> 'field-cards'/);
    expect(code).toMatch(/values \(true, false\)/);
    expect(code).not.toMatch(/set_coin_payouts\(true\)/);
    expect(code).toMatch(/grant execute on function public\.set_coin_payouts\(boolean\) to service_role/);
  });
  it('pays only an unflagged session', () => {
    expect(code).toMatch(/not coalesce\(v_suspect, true\)/);
  });
});

describe('payout rides on the integrity-gated collect channel', () => {
  const base = { signedIn: true, receipt: { id: 'r', rankPosition: 'top', expiresAt: '' } as never, score: 0.9 };
  it('never claims for a lookup (identification-only) observation, new or repeat', () => {
    expect(shouldClaim({ ...base, channel: 'lookup', wasHeld: false })).toBe(false);
    expect(shouldClaimRepeat({ ...base, channel: 'lookup', wasHeld: true })).toBe(false);
  });
  it('claims a repeat only for a held card on the collect channel', () => {
    expect(shouldClaimRepeat({ ...base, channel: 'collect', wasHeld: true })).toBe(true);
    expect(shouldClaimRepeat({ ...base, channel: 'collect', wasHeld: false })).toBe(false);
  });
});

describe('client helpers', () => {
  it('parses the RPC answer and rejects junk', () => {
    const r = parseCardOfTheDay({ day: '2026-12-09', herb_id: 'x', reward: 50, completed: false, resets_at: '2026-12-10T00:00:00Z', payouts_enabled: true });
    expect(r?.reward).toBe(50);
    expect(r?.resetsAt).toBe(Date.parse('2026-12-10T00:00:00Z'));
    expect(parseCardOfTheDay({ day: 'x', herb_id: null })).toBeNull();
  });
  it('formats a countdown and never goes negative', () => {
    expect(formatCountdown(3_723_000)).toBe('1h 02m 03s');
    expect(formatCountdown(-5)).toBe('0h 00m 00s');
    expect(formatCountdownShort(80_640_000)).toBe('22h 24m');
    expect(formatCountdownShort(-5)).toBe('0h 00m');
  });
});
