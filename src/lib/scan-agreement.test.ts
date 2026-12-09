import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AGREEMENT_COPY,
  AGREEMENT_LINKS,
  AGREEMENT_STORAGE_KEY,
  AGREEMENT_VERSION,
  hasAgreed,
  isAgreementEnforced,
  readAgreement,
  recordAgreement,
} from './scan-agreement';

function store(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
}
afterEach(() => vi.unstubAllEnvs());

describe('first-scan agreement', () => {
  it('is shown once: not agreed, then agreed for that scope only', () => {
    const s = store();
    expect(hasAgreed(s, 'u1')).toBe(false);
    expect(recordAgreement(s, 'u1', new Date('2026-12-08T00:00:00Z'))).toBe(true);
    expect(hasAgreed(s, 'u1')).toBe(true);
    expect(hasAgreed(s, 'u2')).toBe(false);
    expect(readAgreement(s, 'u1')).toEqual({ version: AGREEMENT_VERSION, acceptedAt: '2026-12-08T00:00:00.000Z' });
  });
  it('re-prompts only when the version is raised above the stored one', () => {
    const old = store({ [`${AGREEMENT_STORAGE_KEY}:u1`]: JSON.stringify({ version: AGREEMENT_VERSION - 1, acceptedAt: 'x' }) });
    expect(hasAgreed(old, 'u1')).toBe(false);
    const same = store({ [`${AGREEMENT_STORAGE_KEY}:u1`]: JSON.stringify({ version: AGREEMENT_VERSION, acceptedAt: 'x' }) });
    expect(hasAgreed(same, 'u1')).toBe(true);
  });
  it('malformed or blocked storage reads as not agreed, never throws', () => {
    expect(hasAgreed(store({ [`${AGREEMENT_STORAGE_KEY}:u1`]: '{nope' }), 'u1')).toBe(false);
    expect(hasAgreed(null, 'u1')).toBe(false);
    expect(recordAgreement(null, 'u1')).toBe(false);
  });
  it('covers the six required topics, links the three pages, and describes coins as virtual', () => {
    expect(AGREEMENT_COPY.sections.map((x) => x.id)).toEqual(['identification', 'medicinal', 'exploration', 'encounters', 'fair-play', 'currency']);
    expect(AGREEMENT_LINKS.map((l) => l.href)).toEqual(['/terms', '/privacy', '/safety']);
    expect(AGREEMENT_COPY.sections.find((x) => x.id === 'currency')!.body).toMatch(/virtual reward with no monetary value/i);
    const body = AGREEMENT_COPY.sections.find((x) => x.id === 'currency')!.body;
    expect(body).toMatch(/cannot be bought/i);
    expect(body).toMatch(/transferred or exchanged/i);
    expect(body).toMatch(/may change/i);
    expect(body).not.toMatch(/no virtual currency/i);
  });
  it('is version 2, so everyone who accepted the old "no currency" wording is asked again', () => {
    expect(AGREEMENT_VERSION).toBe(2);
    const v1 = store({ [`${AGREEMENT_STORAGE_KEY}:u1`]: JSON.stringify({ version: 1, acceptedAt: 'x' }) });
    expect(hasAgreed(v1, 'u1')).toBe(false);
  });
  it('is inert unless the flag family is on', () => {
    expect(isAgreementEnforced(false)).toBe(false);
    expect(isAgreementEnforced(true)).toBe(true);
    vi.stubEnv('NEXT_PUBLIC_SCAN_AGREEMENT', 'on');
    expect(isAgreementEnforced(false)).toBe(true);
  });
  it('never blocks browsing: only the scan panel reads it, and it imports no store or reducer', () => {
    const lib = readFileSync('src/lib/scan-agreement.ts', 'utf8');
    expect(lib).not.toMatch(/herbdex-reducer|progression|supabase/);
    const users = ['src/app/herbdex/page.tsx', 'src/components/herbdex/HerbdexProvider.tsx'].map((f) => {
      try {
        return readFileSync(f, 'utf8');
      } catch {
        return '';
      }
    });
    for (const u of users) expect(u).not.toMatch(/scan-agreement|useFirstScanAgreement/);
  });
  it('keeps the photo-consent sheet separate: ScanPanel renders both, the consent module is unchanged in kind', () => {
    const panel = readFileSync('src/components/scan/ScanPanel.tsx', 'utf8');
    expect(panel).toMatch(/FirstScanAgreement/);
    expect(panel).toMatch(/ScanStageConsent/);
    expect(readFileSync('src/lib/scan-consent.ts', 'utf8')).not.toMatch(/scan-agreement/);
  });
  it('flags the legal text for professional review', () => {
    const doc = readFileSync('docs/release/legal/REVIEW-NEEDED.md', 'utf8');
    expect(doc).toMatch(/professional legal review/);
    expect(doc).toMatch(/Virtual currency/);
  });
  it('/terms and /privacy describe coins the same way the agreement does', () => {
    const terms = readFileSync('src/app/terms/page.tsx', 'utf8');
    const privacy = readFileSync('src/app/privacy/page.tsx', 'utf8');
    for (const doc of [terms, privacy]) {
      expect(doc).toMatch(/no monetary value/i);
      expect(doc).toMatch(/transferred/i);
      expect(doc).toMatch(/may change/i);
    }
    expect(terms).toMatch(/cannot be\s+purchased/i);
    expect(privacy).toMatch(/cannot be bought/i);
  });
});
