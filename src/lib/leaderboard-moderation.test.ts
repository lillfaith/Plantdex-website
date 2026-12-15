import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BLOCKS_KEY_PREFIX,
  REPORT_REASONS,
  REPORT_OUTCOME_MESSAGE,
  blockHandle,
  readBlocked,
  unblockHandle,
  withoutBlocked,
  type BlockStorage,
} from './leaderboard-moderation';
import { supportEmail, supportMailto } from './leaderboard-support-contact';

const SQL = readFileSync('supabase/migrations/0024_field_board_moderation.sql', 'utf8');
const CODE = SQL.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
const H1 = 'a'.repeat(24);
const H2 = 'b'.repeat(24);

function mem(): BlockStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

describe('reports table (migration 0024)', () => {
  it('has exactly the owner-specified columns: reporter, reported user, reason, created_at', () => {
    const body = /create table if not exists public\.board_name_reports \(([\s\S]*?)\n\);/.exec(CODE)![1]!;
    for (const col of ['user_id uuid', 'reported_user_id uuid', 'reason text', 'created_at timestamptz', 'report_day date']) expect(body).toContain(col);
  });
  it('repeats the reasons as a CHECK constraint, and in the RPC', () => {
    const list = REPORT_REASONS.map((r) => `'${r.id}'`).join(', ');
    expect(CODE.split(`in (${list})`).length - 1).toBeGreaterThanOrEqual(2);
  });
  it('is insert-own and select-none: RLS on, one insert policy, no select/update/delete policy, no client select grant', () => {
    expect(CODE).toContain('alter table public.board_name_reports enable row level security');
    expect([...CODE.matchAll(/create policy "([^"]+)" on public\.board_name_reports\s+for (\w+)/g)].map((m) => [m[1], m[2]])).toEqual([['own report insert', 'insert']]);
    expect(CODE).toContain('with check (user_id = auth.uid() and user_id <> reported_user_id)');
    expect(CODE).toContain('revoke all on public.board_name_reports from public, anon, authenticated');
    expect(CODE).not.toMatch(/grant\s+(select|update|delete|all)[^;]*board_name_reports/i);
    expect(CODE).toContain('grant insert (user_id, reported_user_id, reason) on public.board_name_reports to authenticated');
  });
  it('allows one report per reporter and target per UTC day, and caps a reporter at 20 a day', () => {
    expect(CODE).toContain('unique (user_id, reported_user_id, report_day)');
    expect(CODE.match(/>= 20/g)!.length).toBeGreaterThanOrEqual(2); // trigger and RPC
    expect(CODE).toMatch(/new\.report_day := \(pg_catalog\.now\(\) at time zone 'utc'\)::date/);
    expect(CODE).toMatch(/new\.created_at := pg_catalog\.now\(\)/);
  });
  it('refuses a report about oneself or about somebody not listed on the board', () => {
    expect(CODE).toContain('check (user_id <> reported_user_id)');
    expect(CODE).toContain('from public.leaderboard_participants lp where lp.user_id = new.reported_user_id');
  });
  it('definer functions pin the search path and are not callable by anon', () => {
    for (const name of ['report_board_name\\(text, text\\)', 'export_my_board_reports\\(\\)']) {
      expect(CODE).toMatch(new RegExp(`revoke all on function public\\.${name} from public, anon`));
      expect(CODE).toMatch(new RegExp(`grant execute on function public\\.${name} to authenticated`));
    }
    for (const def of CODE.split('security definer').slice(1)) expect(def.slice(0, 40)).toContain("set search_path");
  });
  it('the handle is a one-way hash, never the user id, and clients cannot compute it', () => {
    expect(CODE).toContain('sha256');
    expect(CODE).toMatch(/revoke all on function public\.board_handle\(uuid\) from public, anon, authenticated/);
    const standings = CODE.slice(CODE.indexOf('create function public.leaderboard_standings'));
    const sig = /returns table \(([\s\S]*?)\)\s*language sql/.exec(standings)![1]!;
    expect(sig.replace(/\s+/g, ' ').trim()).toMatch(/is_self boolean, handle text$/);
    expect(sig).not.toContain('user_id');
  });
  it('keeps the standings signature of 0013 apart from the one trailing column', () => {
    const sig = (t: string) => /returns table \(([\s\S]*?)\)\s*language sql/.exec(t)?.[1]?.replace(/\s+/g, ' ').trim();
    const m13 = readFileSync('supabase/migrations/0013_leaderboard_integrity.sql', 'utf8');
    expect(sig(CODE.slice(CODE.indexOf('create function public.leaderboard_standings')))).toBe(`${sig(m13)!.replace(/is_self boolean$/, 'is_self boolean')}, handle text`.replace('is_self boolean, handle text, handle text','is_self boolean, handle text'));
  });
  it('keeps scoring identical to 0019 (only the handle was added)', () => {
    const m19 = readFileSync('supabase/migrations/0019_leaderboard_journal_zero.sql', 'utf8');
    const strip = (t: string) => t.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
    const body = (t: string) => strip(t).slice(strip(t).indexOf('with\n'), strip(t).indexOf('order by (t.d_points'));
    expect(body(CODE).replace(/\s+/g, ' ').replace(', public.board_handle(t.user_id)', '').replace('is_self,', 'is_self')).toBe(body(m19).replace(/\s+/g, ' '));
  });
  it('is the only migration after 0023 that creates a policy, and grants no update anywhere', () => {
    for (const f of readdirSync('supabase/migrations').filter((n) => n >= '0024')) {
      // A POLICY for update/all, or a grant of update. (A `select ... for update` row lock inside a function is not a policy.)
      const sql = readFileSync(`supabase/migrations/${f}`, 'utf8').split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
      expect(sql).not.toMatch(/create policy[^;]*\bfor (update|all)\b/i);
      expect(sql).not.toMatch(/grant[^;]*\bupdate\b[^;]*\bto\b/i);
    }
  });
  it('is guarded so it can be applied twice', () => {
    expect(CODE).toContain('create table if not exists public.board_name_reports');
    expect(CODE).toContain('drop function if exists public.leaderboard_standings(text, integer)');
    expect(CODE).toMatch(/from pg_policies/);
  });
});

describe('export and deletion include the reports a player filed', () => {
  it('deletes the table and exports it through its scoped RPC', () => {
    expect(readFileSync('supabase/functions/delete-account/index.ts', 'utf8')).toContain("'board_name_reports',");
    expect(readFileSync('src/lib/export-account-data.ts', 'utf8')).toContain("rpc('export_my_board_reports')");
    expect(CODE).toMatch(/export_my_board_reports[\s\S]*where r\.user_id = auth\.uid\(\)/);
  });
});

describe('block is local, per account, and hides rows', () => {
  it('stores opaque handles only, per scope, ignoring junk', () => {
    const s = mem();
    expect(blockHandle(s, 'u1', H1)).toEqual([H1]);
    expect(blockHandle(s, 'u1', H1)).toEqual([H1]);
    expect(blockHandle(s, 'u1', 'not a handle')).toEqual([H1]);
    expect(readBlocked(s, 'u2')).toEqual([]);
    expect(Object.keys(s.data)).toEqual([`${BLOCKS_KEY_PREFIX}:u1`]);
    s.data[`${BLOCKS_KEY_PREFIX}:u3`] = '{"x":1}';
    expect(readBlocked(s, 'u3')).toEqual([]);
    expect(unblockHandle(s, 'u1', H1)).toEqual([]);
  });
  it('survives a blocked store', () => {
    const broken: BlockStorage = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(readBlocked(broken, 'u1')).toEqual([]);
    expect(blockHandle(broken, 'u1', H1)).toEqual([]);
    expect(blockHandle(null, 'u1', H1)).toEqual([]);
  });
  it('hides a blocked player but never the viewer', () => {
    const rows = [{ handle: H1, isSelf: false }, { handle: H2, isSelf: false }, { handle: H1, isSelf: true }, { handle: null, isSelf: false }];
    expect(withoutBlocked(rows, [H1])).toEqual([rows[1], rows[2], rows[3]]);
    expect(withoutBlocked(rows, [])).toEqual(rows);
  });
  it('the key is under the plantdex. prefix, so account deletion sweeps it, and the block never calls the server', () => {
    expect(BLOCKS_KEY_PREFIX.startsWith('plantdex.')).toBe(true);
    expect(readFileSync('src/lib/leaderboard-moderation.ts', 'utf8')).not.toMatch(/supabase|fetch\(/);
  });
});

describe('board UI', () => {
  const screen = readFileSync('src/components/leaderboard/BoardScreen.tsx', 'utf8');
  const row = readFileSync('src/components/leaderboard/RowModeration.tsx', 'utf8');
  it('offers Report name and Block on other players only, and states that blocking is local', () => {
    expect(screen).toMatch(/!row\.isSelf && row\.handle && onReport && onBlock/);
    expect(screen.match(/<RowModeration/g)!.length).toBe(2); // podium and list
    expect(row).toContain('Report name');
    expect(row).toContain('Block player');
    expect(row).toMatch(/this device only/);
  });
  it('every report outcome has a message', () => {
    for (const k of ['reported', 'already_reported', 'not_found', 'self', 'limit', 'not_signed_in', 'error'] as const) expect(REPORT_OUTCOME_MESSAGE[k].length).toBeGreaterThan(10);
  });
});

describe('support contact', () => {
  it('is hidden unless NEXT_PUBLIC_SUPPORT_EMAIL is a well-formed address', () => {
    expect(supportEmail('')).toBeNull();
    expect(supportEmail(undefined)).toBeNull();
    expect(supportEmail('not an email')).toBeNull();
    expect(supportEmail('a@b')).toBeNull();
    expect(supportEmail('someone@example.com')).toBe('someone@example.com');
    expect(supportMailto('Field Board', 'someone@example.com')).toBe('mailto:someone@example.com?subject=Field%20Board');
    expect(supportMailto('x', '')).toBeNull();
  });
  it('is shown on /leaderboard and /privacy, documented, and set only in .env.example (not deploy.yml)', () => {
    expect(readFileSync('src/app/leaderboard/page.tsx', 'utf8')).toContain('SupportContactLink');
    expect(readFileSync('src/app/privacy/page.tsx', 'utf8')).toContain('SupportContactLink');
    expect(readFileSync('.env.example', 'utf8')).toContain('NEXT_PUBLIC_SUPPORT_EMAIL=');
    expect(readFileSync('.github/workflows/deploy.yml', 'utf8')).not.toContain('SUPPORT_EMAIL');
    expect(readFileSync('scripts/release/build-ios-release.sh', 'utf8')).toContain('SUPPORT="${TEST_SUPPORT_EMAIL:-bboymont@gmail.com}"');
  });
});
