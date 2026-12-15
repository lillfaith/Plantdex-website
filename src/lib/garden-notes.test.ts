import { describe, expect, it } from 'vitest';
import { agoLabel, newestUnread, noteModes, onePerPlant, placeBubble, seedRevealed } from './garden-notes';
import { loadFeed, markNoteRead } from './while-away/store';
import { readFileSync } from 'node:fs';

const rows = [
  { id: 'a', herbId: 'p1', at: 100 },
  { id: 'b', herbId: 'p2', at: 300 },
  { id: 'c', herbId: 'p3', at: 200 },
];

describe('garden note bubbles', () => {
  it('previews the newest unread and marks the rest with envelopes', () => {
    expect(newestUnread(rows, [])?.id).toBe('b');
    const revealed = seedRevealed(rows, [], []);
    const m = noteModes(rows, [], revealed, null);
    expect(m.get('b')).toBe('preview');
    expect(m.get('a')).toBe('marker');
    expect(m.get('c')).toBe('marker');
  });
  it('shows nothing for a read note that was never revealed', () => {
    expect(noteModes(rows, ['a'], ['b'], null).has('a')).toBe(false);
  });
  it('opens one note at a time and keeps a collapsed note as a preview', () => {
    let m = noteModes(rows, [], ['b'], 'a');
    expect([...m.values()].filter((v) => v === 'open')).toHaveLength(1);
    expect(m.get('b')).toBe('marker');
    m = noteModes(rows, ['a'], ['b', 'a'], null); // collapsed after being read
    expect(m.get('a')).toBe('preview');
  });
  it('keeps the latest note as the preview even once it has been read', () => {
    expect(seedRevealed(rows, ['a', 'b', 'c'], [])).toEqual(['b']);
    expect(seedRevealed(rows, ['b'], [])).toEqual(['b']); // the latest is read, others are not: same bubble, others stay envelopes
    expect(noteModes(rows, ['b'], ['b'], null).get('a')).toBe('marker');
    expect(noteModes(rows, ['a', 'b', 'c'], ['b'], null).get('b')).toBe('preview');
  });
  it('seeds the first preview once and keeps it', () => {
    const first = seedRevealed(rows, [], []);
    expect(seedRevealed(rows, ['b'], first)).toBe(first);
  });
  it('one note per plant, newest wins', () => {
    expect(onePerPlant([{ id: 'x', herbId: 'p', at: 1 }, { id: 'y', herbId: 'p', at: 2 }]).map((r) => r.id)).toEqual(['y']);
  });
  it('keeps the bubble inside the scene with the tail on the sprite, and flips when there is no room above', () => {
    const edge = placeBubble(10, 178, 390, 300, 52);
    expect(edge.left).toBe(8);
    expect(edge.tail).toBe(14);
    const right = placeBubble(385, 248, 390, 300, 160);
    expect(right.left + 248).toBeLessThanOrEqual(382);
    expect(right.left + right.tail).toBeGreaterThan(360);
    expect(placeBubble(200, 178, 390, 20, 52).below).toBe(true);
  });
  it('labels a note\'s age in minutes, hours or days', () => {
    const now = 10_000_000_000;
    expect(agoLabel(now - 20_000, now)).toBe('1m ago');
    expect(agoLabel(now - 5 * 60_000, now)).toBe('5m ago');
    expect(agoLabel(now - 59 * 60_000, now)).toBe('59m ago');
    expect(agoLabel(now - 60 * 60_000, now)).toBe('1h ago');
    expect(agoLabel(now - 23.9 * 3_600_000, now)).toBe('23h ago');
    expect(agoLabel(now - 24 * 3_600_000, now)).toBe('1d ago');
    expect(agoLabel(now - 3.5 * 86_400_000, now)).toBe('3d ago');
  });
  it('is pure: no clock, store or progression', () => {
    const src = readFileSync('src/lib/garden-notes.ts', 'utf8');
    expect(src).not.toMatch(/Date\.now|Math\.random|localStorage|herbdex-reducer|progression/);
  });
});

describe('read state', () => {
  const kv = (() => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() } as Storage;
  })();
  it('marking an id that is not in the snapshot writes nothing', () => {
    expect(markNoteRead(kv, 'device', 'us-ga', 'nope')).toBe(false);
    void loadFeed;
  });
});

describe('opening a note', () => {
  it('collapses every other plant to an envelope', () => {
    const m = noteModes(rows, [], ['b', 'a'], 'a');
    expect(m.get('a')).toBe('open');
    expect(m.get('b')).toBe('marker');
    expect(m.get('c')).toBe('marker');
    expect(noteModes(rows, [], ['b', 'a'], null).get('b')).toBe('preview');
  });
});
