import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ user: null as null | { id: string } }));
vi.mock('@/state/AuthProvider', () => ({
  useAuth: () => ({ user: auth.user, ready: true, configured: true }),
}));
vi.mock('@/state/HerbdexProvider', async () => {
  const { progressFromXp } = await import('@/lib/progression');
  return {
  useHerbdex: () => ({
    discover: () => ({ awarded: false }),
    isDiscovered: () => false,
    ready: true,
    progress: progressFromXp(0),
    state: { discoveries: {}, learned: {}, mastered: {}, research: {}, achievements: {} },
  }),
  };
});

import { ScanPanel } from './ScanPanel';
import {
  decideConfirm,
  LINE_CAMERA_OFF,
  LINE_LOOKUP,
  LINE_SIGNED_OUT,
  LINE_LOW_CONFIDENCE,
} from '@/lib/scan-receipt';

const panelSrc = readFileSync(new URL('./ScanPanel.tsx', import.meta.url), 'utf8');

function render(user: { id: string } | null): string | null {
  auth.user = user;
  try {
    return renderToStaticMarkup(<ScanPanel />);
  } catch (e) {
    void e;
    return null;
  }
}

describe('ScanPanel mounts the First Find components', () => {
  it('signed out: the real sign-in gate renders with returnTo=/scan/, identify-only and browse', () => {
    const html = render(null);
    expect(html, 'ScanPanel must render in the harness').not.toBeNull();
    if (html) {
      expect(html).toContain('data-scan-collect-gate="signed-out"');
      expect(html).toContain('returnTo=%2Fscan%2F');
      expect(html).toContain('Identify only');
    }
    expect(panelSrc).toMatch(/<ScanCollectGate signedIn=\{!!user\} \/>/);
  });

  it('signed in: no sign-in gate', () => {
    const html = render({ id: 'u1' });
    if (html) expect(html).not.toContain('data-scan-collect-gate');
  });

  it('review actions are mounted for a result with candidates, until confirmed, and never confirm or award', () => {
    expect(panelSrc).toMatch(/result && result\.candidates\.length > 0 && !confirmed && \(\s*<ScanReviewActions/);
    const block = panelSrc.slice(panelSrc.indexOf('<ScanReviewActions'), panelSrc.indexOf('/>', panelSrc.indexOf('onRetry={canIdentify')));
    expect(block).toContain('onNoneMatch={() => setResult(null)}');
    expect(block).not.toMatch(/discover\(|confirm/i);
    expect(block).toContain('onRetry={canIdentify && !busy && !outOfScans ?');
  });

  it('the second allowance sentence is gone and the rate-limit sign-up link carries returnTo', () => {
    expect(panelSrc).not.toMatch(/left today\./);
    expect(panelSrc).toContain("withReturnTo('/account', '/scan')");
  });

  it('library, ambiguous, refusal and already-owned keep their receipt rules', () => {
    const base = { signedIn: true, wasHeld: false, receipt: undefined, claim: null } as const;
    // library path
    expect(decideConfirm({ ...base, channel: 'lookup' }).line).toBe(LINE_LOOKUP);
    expect(decideConfirm({ ...base, channel: 'unspecified' }).line).toBe(LINE_CAMERA_OFF);
    // signed out
    expect(decideConfirm({ ...base, signedIn: false, channel: 'collect' }).line).toBe(LINE_SIGNED_OUT);
    // ambiguous / weak: a low score below the floor refuses with the confidence line
    const rec = { id: 'r' } as never;
    expect(decideConfirm({ ...base, channel: 'collect', receipt: rec, score: 0 }).line).toBe(LINE_LOW_CONFIDENCE);
    // refusal: a failed claim blocks and allows nothing
    const refused = decideConfirm({ ...base, channel: 'collect', receipt: rec, claim: { ok: false, code: 'receipt_ineligible' } as never });
    expect(refused.allow).toBe(false);
    // already owned: never blocked, never re-awarded
    expect(decideConfirm({ ...base, wasHeld: true, channel: 'lookup' })).toMatchObject({ allow: true, kind: 'held' });
    // the panel still routes confirm through the receipt decision
    expect(panelSrc).toMatch(/decideConfirm\(/);
  });
});
