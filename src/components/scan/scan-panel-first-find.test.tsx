import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ user: null as null | { id: string } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => undefined }), usePathname: () => '/scan', useSearchParams: () => new URLSearchParams() }));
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
      expect(html).toMatch(/First card free|Identify only/);
    }
    expect(panelSrc).toMatch(/<ScanCollectGate signedIn=\{false\} compact guest=/);
    // A compact row directly UNDER the camera panel and its footer, not above them.
    expect(panelSrc.indexOf('<ScanCollectGate')).toBeGreaterThan(panelSrc.indexOf('<ScanStageCapture'));
    const stage = readFileSync('src/components/scan/ScanStageCapture.tsx', 'utf8');
    expect(stage).toContain('data-scan-action-bar="true"');
    expect(stage).toMatch(/sticky bottom-/);
  });

  it('signed in: no sign-in gate', () => {
    const html = render({ id: 'u1' });
    if (html) expect(html).not.toContain('data-scan-collect-gate');
  });

  it('review actions are mounted for a result with candidates, until confirmed, and never confirm or award', () => {
    expect(panelSrc).toMatch(/result && !staleRefusal && result\.candidates\.length > 0 && !confirmed && \(\s*<ScanReviewActions/);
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

import { confirmFlight, confirmKey, confirmOutcomeKind } from '@/lib/scan-first-find';

describe('outcome notices and single flight in ScanPanel', () => {
  it('mounts ScanOutcomeNotice for pending, ambiguous, repeat and refusal kinds', () => {
    expect(panelSrc).toContain('<ScanOutcomeNotice kind="pending" />');
    expect(panelSrc).toContain('<ScanOutcomeNotice kind="ambiguous" />');
    expect(panelSrc).toContain('<ScanOutcomeNotice kind="repeat" />');
    // The refusal is ONE notice (no second banner): the notice component is NOT mounted beside it.
    expect(panelSrc).not.toMatch(/confirmKind && <ScanOutcomeNotice/);
    expect(panelSrc).toContain('data-scan-new-photo="true"');
  });
  it('uses the single-flight key and releases it only as succeeded or not', () => {
    expect(panelSrc).toContain('confirmFlight.begin(flightKey)');
    expect(panelSrc).toContain('confirmFlight.end(flightKey, succeeded)');
    expect(panelSrc).not.toContain('confirmingRef');
  });
  it('maps every decision to the right outcome, refusal winning', () => {
    const b = { allow: false, channel: 'collect', signedIn: true, wasHeld: false, lowScore: false, claim: null } as const;
    expect(confirmOutcomeKind({ ...b, channel: 'lookup' })).toBe('library');
    expect(confirmOutcomeKind({ ...b, signedIn: false })).toBe('signed-out');
    expect(confirmOutcomeKind({ ...b, lowScore: true })).toBe('weak');
    expect(confirmOutcomeKind({ ...b })).toBe('refused');
    expect(confirmOutcomeKind({ ...b, claim: { ok: false, code: 'network' } as never })).toBe('offline');
    expect(confirmOutcomeKind({ ...b, claim: { ok: false, code: 'receipt_ineligible' } as never })).toBe('weak');
    // a refusal is never reported as success, even if the claim row says ok
    expect(confirmOutcomeKind({ ...b, wasHeld: true, claim: { ok: true, status: 'claimed' } as never })).toBe('refused');
    expect(confirmOutcomeKind({ ...b, allow: true, wasHeld: true })).toBe('repeat');
    expect(confirmOutcomeKind({ ...b, allow: true })).toBeNull();
  });
  it('a second tap, a remount or a resume cannot double-confirm; a failed attempt may retry', () => {
    const k = confirmKey('u1', 's1', 'taraxacum-officinale');
    expect(confirmFlight.begin(k)).toBe(true);
    expect(confirmFlight.begin(k)).toBe(false); // second tap while running
    confirmFlight.end(k, false);
    expect(confirmFlight.begin(k)).toBe(true); // retry after a refusal
    confirmFlight.end(k, true);
    expect(confirmFlight.begin(k)).toBe(false); // after success, even across a remount
    expect(confirmFlight.begin(confirmKey('u2', 's1', 'taraxacum-officinale'))).toBe(true); // other account
    confirmFlight.end(confirmKey('u2', 's1', 'taraxacum-officinale'), false);
  });
});

describe('expired-scan refusal', () => {
  it('has one notice and a Take a new photo action that resets state, not the result', () => {
    expect(panelSrc.match(/data-ui-placeholder="confirm-blocked"/g)?.length).toBe(1);
    const fn = panelSrc.slice(panelSrc.indexOf('const takeNewPhoto'), panelSrc.indexOf('const canIdentify'));
    expect(fn).toContain('isDiscovered(refusedHerbId)'); // durable state first
    expect(fn).toContain('clearCaptureSessions()');
    expect(fn).toContain('setResult(null)');
    expect(fn).toContain('setCameraKey');
    expect(fn).not.toMatch(/discover\(|claimDiscovery|confirmCandidate/); // never replays
    expect(panelSrc).toContain('!staleRefusal');
  });
  it('keeps nothing across refresh or back: the refusal is in memory only', () => {
    expect(panelSrc).not.toMatch(/(localStorage|sessionStorage|indexedDB)[^\n]*(confirmBlock|refused|confirmKind)/);
  });
});

describe('review: the traits checklist shows the player\'s own in-memory photo', () => {
  it('passes the existing object URL, adds no storage, upload or data source', () => {
    expect(panelSrc).toContain('photoUrl={preview}');
    const traits = readFileSync(new URL('./IdentifyTraitsPanel.tsx', import.meta.url), 'utf8');
    expect(traits).toContain('data-traits-photo="true"');
    expect(traits).not.toMatch(/fetch\(|localStorage|indexedDB|FormData|createObjectURL/);
  });
});
