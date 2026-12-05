import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAILY_BOARD_SIZE } from './research';
import { RESEARCH_XP } from './progression';

const sql = readFileSync('supabase/migrations/0017_daily_research_offers.sql', 'utf8');
const code = sql.replace(/--.*$/gm, '');

describe('0017 daily research offers (schema)', () => {
  it('pins the SQL board size to DAILY_BOARD_SIZE', () => {
    const n = /daily_board_size\(\)[\s\S]*?select\s+(\d+)/.exec(code)?.[1];
    expect(Number(n)).toBe(DAILY_BOARD_SIZE);
  });
  it('leaves the reward amount alone', () => {
    expect(RESEARCH_XP.daily).toBe(25);
    expect(code).not.toMatch(/\bxp\b/i);
  });
  it('gives clients read-only access to offers and no update or delete policy', () => {
    expect(code).toMatch(/create policy "own research offers read"[\s\S]*?for select/);
    expect(code).not.toMatch(/for (insert|update|delete|all)/i);
    expect(code).toMatch(/grant select on table public\.research_daily_offers to authenticated/);
  });
  it('shape-checks the task id and keys it by account', () => {
    expect(code).toContain("task_id ~ '^daily:[a-z]+:[a-z0-9-]+$'");
    expect(code).toMatch(/primary key \(user_id, task_id\)/);
  });
  it('takes the board day from the server clock, never a parameter', () => {
    expect(code).not.toMatch(/p_board_day|p_day\b/);
    expect(code).toContain("at time zone 'utc'");
  });
  it('makes both writers service-role only and locks per account', () => {
    for (const fn of ['record_daily_offers(uuid, text[], integer)', 'complete_daily_research(uuid, text, timestamptz)']) {
      expect(code).toContain(`revoke all on function public.${fn} from public, anon, authenticated`);
      expect(code).toContain(`grant execute on function public.${fn} to service_role`);
    }
    expect(code).toContain('pg_advisory_xact_lock');
    expect(code).toMatch(/security definer set search_path = ''/);
  });
  it('gates every writer with a trigger that spares standing tasks', () => {
    expect(code).toMatch(/before insert on public\.research_completions/);
    expect(code).toContain("new.task_id not like 'daily:%'");
  });
});
