import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/app/globals.css', 'utf8');
const rem = (name: string) => Number(new RegExp(`${name}:\\s*([0-9.]+)rem`).exec(css)![1]);

describe('fine print token', () => {
  it('is rem-based and never below 11px', () => {
    expect(rem('--text-fine') * 16).toBeGreaterThanOrEqual(11);
    expect(rem('--text-fine-small') * 16).toBeGreaterThanOrEqual(11);
    expect(rem('--text-fine')).toBeCloseTo(0.875 * 0.8, 3);
  });
  it('is applied to the disclaimer bodies and never to a printed-card warning', () => {
    const notice = readFileSync('src/components/SafetyNotice.tsx', 'utf8');
    expect(notice.match(/fine-print/g)).toHaveLength(3); // brief line, context, education line
    expect(readFileSync('src/components/scan/ScanCaution.tsx', 'utf8')).toContain('fine-print');
    expect(readFileSync('src/components/SiteFooter.tsx', 'utf8')).toContain('fine-print-xs');
    // The printed-card warning blocks sit after those three and carry none.
    expect(notice.slice(notice.lastIndexOf('fine-print') + 20)).not.toMatch(/fine-print/);
  });
});
