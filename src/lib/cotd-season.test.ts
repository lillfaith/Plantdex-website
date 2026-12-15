import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import seasons from '../data/cotd-seasons.json';
import herbs from '../data/herbs.json';
import expansion from '../data/herbs-expansion.json';
import { COTD_SLOTS, cardWeights, cotdWeight, wheelPosition, type CotdSlot } from './cotd-season';

const sql = readFileSync('supabase/migrations/0030_cotd_season_pick.sql', 'utf8');
const seed = readFileSync('supabase/migrations/0031_cotd_card_seasons_data.sql', 'utf8');
const map = seasons as Record<string, CotdSlot>;
const cards = [...herbs.herbs, ...expansion.herbs] as { id: string; season: string }[];

describe('Card of the Day follows the season plan', () => {
  it('places every card, and agrees with the card\'s own season', () => {
    for (const c of cards) {
      expect(map[c.id], c.id).toBeDefined();
      expect(map[c.id]?.split('-')[1]).toBe(c.season);
    }
    expect(Object.keys(map)).toHaveLength(cards.length);
  });
  it('the data migration holds exactly the json', () => {
    for (const [id, slot] of Object.entries(map)) expect(seed).toContain(`('${id}', '${slot}')`);
    expect((seed.match(/^  \('[a-z0-9-]+', '[a-z-]+'\)/gm) ?? []).length).toBe(Object.keys(map).length);
  });
  it('mirrors the SQL weights and centres', () => {
    for (const w of ['6::numeric', '4::numeric', '2::numeric', '0.5::numeric', '0.05::numeric']) expect(sql).toContain(w);
    for (const [slot, pos] of Object.entries({ 'early-winter': 11.5, 'late-winter': 1.5, 'late-autumn': 10.5, 'early-spring': 2.5 })) {
      expect(sql).toMatch(new RegExp(`when '${slot}' then ${pos}`));
    }
  });
  it('never zero: any card can still be drawn', () => {
    for (const slot of COTD_SLOTS) for (let m = 0; m < 12; m += 0.5) expect(cotdWeight(slot, m)).toBeGreaterThan(0);
  });
  it('mid December favours late autumn, early winter and late winter', () => {
    const pos = wheelPosition('2026-12-15');
    const ids = cards.map((c) => c.id);
    const w = cardWeights(map, ids, pos);
    const total = Object.values(w).reduce((n, v) => n + v, 0);
    const share = (slots: CotdSlot[]) =>
      ids.filter((id) => slots.includes(map[id] as CotdSlot)).reduce((n, id) => n + (w[id] ?? 0), 0) / total;
    expect(share(['early-winter', 'late-autumn', 'late-winter'])).toBeGreaterThan(0.55);
    expect(share(['early-summer', 'mid-summer', 'late-summer'])).toBeLessThan(0.05);
    // a two-card season is not drowned by a thirty-card one
    expect(share(['early-winter'])).toBeGreaterThan(0.25);
  });
  it('wraps around the year: late winter sits near December and early spring', () => {
    expect(cotdWeight('late-winter', wheelPosition('2026-12-31'))).toBe(4);
    expect(cotdWeight('early-winter', wheelPosition('2027-02-10'))).toBeGreaterThanOrEqual(2);
  });
  it('is write-once, server-only and deterministic', () => {
    expect(sql).toContain('on conflict (day) do nothing');
    expect(sql).toContain('md5(p_day::text)');
    expect(sql).not.toMatch(/random\(\)|now\(\)\s*::|clock_timestamp/);
    expect(sql).toMatch(/revoke all on public\.cotd_card_seasons/);
    expect(sql).not.toMatch(/create policy/);
  });
});
