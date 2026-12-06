import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Pins the live security matrix, which needs credentials and cannot run in CI, so it must not rot silently
 * or ever be pointed at production or hold a privileged key.
 */
const E2E = readFileSync('e2e/security-matrix.e2e.test.ts', 'utf8');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
const code = strip(E2E);

describe('the live security matrix', () => {
  it('runs against the TEST project only and is skipped without credentials', () => {
    expect(code).toContain("import { assertTestProject } from './e2e-guard'");
    expect(code).toMatch(/assertTestProject\(URL\)/);
    expect(code).toContain("'vygiamigomwlvnwkryyl'");
    expect(code).toMatch(/throw new Error\('e2e\/security-matrix\.e2e\.test\.ts refuses to run against the production project\.'\)/);
    expect(code).toContain('describe.skipIf(!configured)');
    expect(code).toContain('Boolean(URL && KEY)');
  });

  it('holds and reads no privileged key and changes no policy', () => {
    expect(code).not.toMatch(/service_role|SERVICE_ROLE|SUPABASE_SERVICE|set_discovery_enforcement|create policy|alter policy|disable row level/i);
    expect(code).toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  });

  it('is excluded from the normal run and uses the live config only', () => {
    const config = readFileSync('vitest.config.ts', 'utf8');
    expect(config).toContain("include: ['src/**/*.test.ts', 'src/**/*.test.tsx']");
    expect(readFileSync('vitest.e2e.config.ts', 'utf8')).toContain("'e2e/**/*.e2e.test.ts'");
  });

  it('cleans up through the real delete-account function and uses disposable emails', () => {
    expect(code).toContain("'delete-account'");
    expect(code).toMatch(/plantdex-e2e-sec-\$\{tag\}-\$\{STAMP\}@mailinator\.com/);
  });

  it('declares every matrix row', () => {
    for (const row of [
      'M0', 'M2/M3', 'M5', 'M6a', 'M6b', 'M6c', 'M7',
      'M8a', 'M8b', 'M8c', 'M8d', 'M8e', 'M8f', 'M8g', 'M9', 'LB',
    ]) {
      expect(E2E, row).toMatch(new RegExp(`it\\((['"\`])${row.replace('/', '\\/')} `));
    }
  });

  it('gates enforcement rows on both the declared and the live state', () => {
    expect(code).toContain("process.env.E2E_ENFORCEMENT === 'on'");
    expect(code).toContain('discovery_rules');
    expect(code).toMatch(/const on = \(\) => WANT_ON && enforcing/);
  });
});
