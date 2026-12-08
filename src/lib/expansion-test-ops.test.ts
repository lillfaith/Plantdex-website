import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** THE TEST-ONLY OPERATIONS PATH (AUTOMATED: reads the files; nothing here touches a project). */
const root = join(import.meta.dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const TEST_REF = 'vgjehmwcpavflbfhbbrp';
const PROD_REF = 'vygiamigomwlvnwkryyl';

describe('TEST-only seeds and probes', () => {
  const mig = read('.github/workflows/run-migration.yml');
  const dep = read('.github/workflows/deploy-function.yml');
  it('run-migration refuses the seeds directory for every project but TEST, by literal comparison', () => {
    expect(mig).toContain(`[ "$PROJECT_REF" != "${TEST_REF}" ]`);
    expect(mig).toContain('Refuse seeds on any project but TEST');
    // the guard runs before the token check and before anything is sent
    expect(mig.indexOf('Refuse seeds on any project but TEST')).toBeLessThan(mig.indexOf('Apply the migration'));
    expect(mig).toContain('FILE="supabase/$DIRECTORY/$MIGRATION"');
  });
  it('still accepts only a file NAME, never a path', () => {
    expect(mig).toContain('*/*|..*) echo "::error::Give a file name, not a path."');
  });
  it('deploy-function sets the expansion secret only for TEST, only to the literal word active', () => {
    expect(dep).toContain(`[ "$PROJECT_REF" != "${TEST_REF}" ]`);
    expect(dep).toContain("'[{\"name\":\"PLANTDEX_EXPANSION\",\"value\":\"active\"}]'");
    expect(dep).toContain("if: ${{ inputs.expansion_mode == 'active' }}");
    expect(dep.indexOf('Set the expansion mode secret')).toBeLessThan(dep.indexOf('- name: Deploy\n'));
  });
  it('the production ref never appears in a seed or probe, and probes are read-only', () => {
    for (const f of ['check-state.sql', 'test-expansion-approved.sql', 'test-expansion-approved.rollback.sql']) {
      expect(read(`supabase/seeds/${f}`), f).not.toContain(PROD_REF);
    }
    const probe = read('supabase/seeds/check-state.sql').split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n');
    expect(probe).not.toMatch(/\b(insert|update|delete|drop|alter|create|truncate|grant|revoke)\b/i);
  });
  it('keeps the 85-card and 80-card seeds out of supabase/migrations', () => {
    const { readdirSync } = require('node:fs') as typeof import('node:fs');
    for (const f of readdirSync(join(root, 'supabase', 'migrations'))) {
      expect(read(`supabase/migrations/${f}`), f).not.toContain('collection-02-draft');
    }
  });
});
