import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('discovery enforcement stays OFF in this release (owner decision, V1 fixes)', () => {
  const sql = readdirSync('supabase/migrations')
    .filter((f) => f.endsWith('.sql'))
    .map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8'))
    .join('\n');
  it('the switch row defaults to false', () => {
    expect(sql).toMatch(/enforce boolean not null default false/);
  });
  it('no migration turns it on', () => {
    // The setter function itself legitimately contains `set enforce = true`; what must not exist is a CALL to it.
    const code = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
    expect(code).not.toMatch(/(select|perform)\s+public\.set_discovery_enforcement\s*\(\s*true/i);
    expect(code).not.toMatch(/update\s+public\.discovery_enforcement\s+set\s+enforce\s*=\s*true/i);
  });
});
