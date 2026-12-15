import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { emptyState } from './herbdex-state';
import { cardOfTheDayDays, COTD_XP, progressFromState, xpForState } from './progression';
import { parseCardOfTheDay } from './coins';
import { profileStats } from './profile-stats';
import type { HerbdexState } from './types';

const T = '2026-12-15T12:00:00.000Z';
const withResearch = (research: Record<string, string>): HerbdexState => ({ ...emptyState(), research });

describe('Card of the Day pays 200 XP, derived from a write-once record', () => {
  it('each UTC day completed is worth COTD_XP and a repeat of the same id adds nothing', () => {
    expect(COTD_XP).toBe(200);
    expect(xpForState(withResearch({ 'cotd:2026-12-15': T }))).toBe(200);
    expect(xpForState(withResearch({ 'cotd:2026-12-15': T, 'cotd:2026-12-16': T }))).toBe(400);
    // A record is a key, so the same day cannot be counted twice.
    expect(cardOfTheDayDays({ 'cotd:2026-12-15': T, 'cotd:2026-12-15 ': T }).length).toBe(1);
  });
  it('malformed ids pay nothing', () => {
    expect(xpForState(withResearch({ 'cotd:soon': T, 'cotd:': T, cotd: T }))).toBe(0);
  });
  it('is not a Field Research task: it never counts as one', () => {
    const stats = profileStats(withResearch({ 'cotd:2026-12-15': T }));
    expect(stats.researchCompleted).toBe(0);
    expect(stats.cardOfTheDayCompleted).toBe(1);
    expect(stats.progress.xp).toBe(200);
    expect(progressFromState(withResearch({ 'cotd:2026-12-15': T })).xp).toBe(200);
  });
});

describe('the server side', () => {
  it('parses xp_reward and treats an older server (no field) as nothing to advertise', () => {
    const base = { herb_id: 'taraxacum-officinale', day: '2026-12-15', reward: 50, resets_at: '2026-12-16T00:00:00Z', payouts_enabled: true };
    expect(parseCardOfTheDay({ ...base, xp_reward: 200 })?.xpReward).toBe(200);
    expect(parseCardOfTheDay(base)?.xpReward).toBe(0);
  });
  const sql = readFileSync('supabase/migrations/0028_cotd_xp.sql', 'utf8');
  it('pays the XP in the same step as the coins, under the same switch, and records nothing new', () => {
    expect(sql).toContain('select 200');
    expect(sql.indexOf('from public.coin_payout_switch')).toBeLessThan(sql.indexOf('v_xp := public.cotd_xp()'));
    expect(sql.indexOf('if v_n = 1 then')).toBeLessThan(sql.indexOf('v_xp := public.cotd_xp()'));
    expect(sql).toContain("'xp_reward', public.cotd_xp()");
    expect(sql).not.toMatch(/insert into public\.research_completions/); // closed since 0027, and the Field Board counts it
  });
  it('adds no client write path and no update policy', () => {
    expect(sql).not.toMatch(/create policy|grant (insert|update|delete)/i);
  });
});

import { slotsCrossedBetween, slotsUnlockedAt } from './field-cards';
describe('XP from the Card of the Day feeds the XP-card (Field Card) celebration', () => {
  it('a Card of the Day that carries XP over a Field Card threshold unlocks it, exactly once', () => {
    // 450 XP is short of the first Field Card (600); a Card of the Day (+200) takes it to 650.
    const before = 450;
    const after = before + COTD_XP;
    const crossed = slotsCrossedBetween(before, after);
    expect(crossed.map((s) => s.ordinal)).toEqual([1]);
    expect(slotsUnlockedAt(after).length).toBe(slotsUnlockedAt(before).length + 1);
    expect(slotsCrossedBetween(after, after)).toEqual([]); // reopening, or the same XP again, announces nothing
  });
  it('the unlock is read from the derived XP the provider already watches, so it needs no separate hook', () => {
    const provider = readFileSync('src/state/HerbdexProvider.tsx', 'utf8');
    expect(provider).toContain('recordUnlocks(progress.xp');
    expect(xpForState(withResearch({ 'cotd:2026-12-15': T }))).toBe(COTD_XP);
  });
});

describe('the unlock celebration counts the Card of the Day XP it was just paid', () => {
  const read = (f: string) => readFileSync(f, 'utf8');
  it('the scan panel hands the celebration the paid XP and the total the player now holds; the celebration subtracts it from its starting point', () => {
    const panel = read('src/components/scan/ScanPanel.tsx');
    expect(panel).toMatch(/bonusXp: cotdXpPaid, xpExpected: progress\.xp \+ outcome\.xpAwarded \+ cotdXpPaid/);
    expect(panel).toMatch(/Math\.max\(progress\.xp, celebrating\.xpExpected\)/);
    expect(read('src/components/herbdex/DiscoveryCelebration.tsx')).toMatch(/xpBefore = xpAfter - result\.xpAwarded - bonusXp/);
  });
});
