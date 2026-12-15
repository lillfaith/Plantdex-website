import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CATALOGUE } from './catalogue';

/** MIGRATION 0020, PINNED (AUTOMATED: reads the SQL; nothing here touches a database). */
const root = join(import.meta.dirname, '..', '..');
const MIG = readFileSync(join(root, 'supabase', 'migrations', '0020_eligible_cards.sql'), 'utf8');
const SEED = readFileSync(join(root, 'supabase', 'seeds', 'test-expansion-85.sql'), 'utf8');
const OLD = readFileSync(join(root, 'supabase', 'migrations', '0013_leaderboard_integrity.sql'), 'utf8');
const draft = JSON.parse(readFileSync(join(root, 'src', 'data', 'herbs-expansion.json'), 'utf8')).herbs as { id: string }[];

const rows = (sql: string) => [...sql.matchAll(/^\s+\('([a-z0-9-]+)', '([a-z0-9-]+)'\),?$/gm)].map((m) => [m[1], m[2]] as const);
const code = (sql: string) => sql.split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n');

describe('TEST-only approved seed (80 cards)', () => {
  const APPROVED = readFileSync(join(root, 'supabase', 'seeds', 'test-expansion-approved.sql'), 'utf8');
  const approved = JSON.parse(readFileSync(join(root, 'src', 'data', 'expansion-approved.json'), 'utf8')) as { ids: string[]; held: Record<string, string> };
  it('lists exactly the owner-approved ids, none of the held ones, and never lives under migrations/', () => {
    expect(rows(APPROVED).map(([id]) => id)).toEqual(approved.ids);
    expect(rows(APPROVED)).toHaveLength(80);
    for (const id of Object.keys(approved.held)) expect(APPROVED).not.toContain(`'${id}'`);
    expect(APPROVED).toContain('NEVER run on production');
    expect(rows(APPROVED).every(([, c]) => c === 'collection-02-draft')).toBe(true);
    expect(code(APPROVED)).toContain('on conflict (card_id) do nothing');
    expect(code(APPROVED)).not.toMatch(/delete|update|drop|truncate/i);
  });
});

describe('0020 eligible_cards', () => {
  it('seeds exactly the default catalogue (45 + 9), so applying it changes nothing', () => {
    expect(rows(MIG).map(([id]) => id)).toEqual(CATALOGUE.map((h) => h.id));
    expect(rows(MIG).filter(([, c]) => c === 'collection-01')).toHaveLength(45);
    expect(rows(MIG).filter(([, c]) => c === 'field-cards')).toHaveLength(9);
  });
  it('keeps the 85 draft cards OUT of the migration and puts them in a TEST-only seed file', () => {
    for (const h of draft) expect(code(MIG)).not.toContain(h.id);
    expect(rows(SEED).map(([id]) => id)).toEqual(draft.map((h) => h.id));
    expect(SEED).toContain('NEVER run on production');
    expect(rows(SEED).every(([, c]) => c === 'collection-02-draft')).toBe(true);
  });
  it('is additive: deletes, rewrites, validates and drops nothing', () => {
    expect(code(MIG)).not.toMatch(/delete\s+from|truncate|validate\s+constraint|drop\s+|update\s+public\.|alter\s+table\s+public\.(?!eligible_cards)/i);
  });
  it('gives no API role any access to the table', () => {
    expect(MIG).toContain('alter table public.eligible_cards enable row level security;');
    expect(MIG).toContain('revoke all on public.eligible_cards from anon, authenticated;');
    expect(code(MIG)).not.toMatch(/create\s+policy|grant\s+(select|insert|update|delete)/i);
  });
  it('replaces is_catalogue_herb with the same signature, reading the table and not an array', () => {
    const fn = MIG.slice(MIG.indexOf('create or replace function public.is_catalogue_herb'));
    expect(fn).toContain('is_catalogue_herb(p text)');
    expect(fn).toContain('from public.eligible_cards');
    expect(fn).not.toMatch(/immutable/);
    expect(fn).toContain('security definer set search_path = \'\'');
    expect(fn).not.toContain('array[');
  });
  it('leaves 0013 untouched and every caller of the function in place', () => {
    expect(OLD).toContain('create or replace function public.is_catalogue_herb(p text)');
    for (const f of ['0016_discovery_capture_enforcement.sql', '0019_leaderboard_journal_zero.sql']) {
      expect(readFileSync(join(root, 'supabase', 'migrations', f), 'utf8')).toContain('is_catalogue_herb(');
    }
  });
  it('has no other hard-coded card list in migrations or function entrypoints', () => {
    const hits = execSync(`grep -rlE "'taraxacum-officinale'" supabase/migrations supabase/functions --include=*.sql --include=index.ts || true`, { cwd: root, encoding: 'utf8' })
      .split('\n').filter(Boolean).sort();
    expect(hits).toEqual(['supabase/migrations/0013_leaderboard_integrity.sql', 'supabase/migrations/0020_eligible_cards.sql', 'supabase/migrations/0031_cotd_card_seasons_data.sql']);
  });
});
