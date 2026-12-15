import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  FIND_COUNTS_RULE,
  LIBRARY_PATH,
  allowanceLine,
  collectGate,
  configuredProviderName,
  createSingleFlight,
  outcomeFromClaim,
  outcomeNotice,
  reconcileBeforeReplay,
  resolveOutcome,
  safeReturnPath,
  signInHref,
  withReturnTo,
  type ScanOutcomeKind,
} from './scan-first-find';
import { consentBodyFor, CONSENT_COPY } from './scan-consent';
import { channelForPhotos, collectAllowed } from './scan-flow';
import { ScanCollectGate } from '@/components/scan/ScanCollectGate';
import { ScanOutcomeNotice, ScanReviewActions } from '@/components/scan/ScanReviewActions';
import { ScanGoal } from '@/components/scan/ScanGoal';
import { progressFromXp } from './progression';
import { getPrintedCard } from './deck';

const read = (p: string) => readFileSync(p, 'utf8');
const KINDS: ScanOutcomeKind[] = ['pending', 'rejected', 'offline', 'timeout', 'library', 'signed-out', 'weak', 'ambiguous', 'unsupported', 'repeat', 'refused', 'confirmed-new'];

describe('allowance label', () => {
  it('is a limit with the real numbers, not a goal', () => {
    expect(allowanceLine({ left: 7, limit: 10 })).toBe('7 of 10 scans left today');
    const html = renderToStaticMarkup(<ScanGoal allowance={{ limit: 5, left: 2, used: 3 }} />);
    expect(html).toContain('2 of 5 scans left today');
    expect(html).not.toMatch(/XP|Level/);
    expect(html).not.toMatch(/goal/i);
    expect(html).not.toContain('earns you XP');
  });
});

describe('signed-out collect area', () => {
  it('says Sign in to collect with a real link carrying returnTo=/scan and an optional target', () => {
    const html = renderToStaticMarkup(<ScanCollectGate signedIn={false} target="/herbdex/taraxacum-officinale" />);
    expect(html).toContain('Sign in to collect');
    expect(html).toContain('Identify only');
    expect(html).toContain('Browse cards');
    expect(html).toContain('href="/account?returnTo=%2Fscan%2F&amp;target=taraxacum-officinale"');
    expect(collectGate({ signedIn: false }).signInHref).toBe('/account?returnTo=%2Fscan%2F');
  });
  it('renders nothing when signed in', () => {
    expect(renderToStaticMarkup(<ScanCollectGate signedIn />)).toBe('');
  });
  it('rejects off-site and malformed targets (open redirect)', () => {
    for (const bad of ['https://evil.test', '//evil.test', 'javascript:alert(1)', '/a\\b', '']) expect(safeReturnPath(bad)).toBeNull();
    expect(signInHref('//evil.test')).toBe('/account?returnTo=%2Fscan%2F');
    expect(withReturnTo('/account', '/scan')).toContain('returnTo=');
  });
  it('the target is display-only: it appears in no request, ranking or claim module', () => {
    for (const f of ['src/lib/scans.ts', 'src/lib/scan-receipt.ts', 'src/lib/scan-capture-session.ts', 'src/lib/plant-match.ts']) {
      expect(read(f)).not.toMatch(/signInHref|returnTo/);
    }
  });
  it('never replays a pre-sign-in result: the signed-out notice says so and no claim is made for it', () => {
    const n = outcomeNotice('signed-out');
    expect(n.earned).toBe(false);
    expect(n.body).toMatch(/will not be added after you sign in/);
    expect(read('src/lib/scan-first-find.ts')).not.toMatch(/claimDiscovery\(|\.discover\(/);
  });
});

describe('camera versus library', () => {
  it('library photos are identify-only and never lead to collect', () => {
    expect(collectAllowed(channelForPhotos([{ source: 'import' }]))).toBe(false);
    expect(collectAllowed(channelForPhotos([{ source: 'import' }, { source: 'camera' }]))).toBe(false);
    expect(LIBRARY_PATH.label).toBe('Identify from library \u00b7 Identify only');
  });
  it('photo UI: one required whole-plant shot first, optional angles disclosed, library path distinct', () => {
    const ui = read('src/components/scan/ObservationPhotos.tsx');
    expect(ui).toContain('Take a photo');
    expect(ui).toContain('slotHidden');
    expect(ui).toContain('{ADD_ANGLE}');
    expect(ui).toContain('data-scan-library');
    expect(ui).toMatch(/!cameraOn \|\| count > 0 \|\| anglesOpen/);
  });
  it('the collecting animation is the panel ABOVE the camera, and the page no longer hides it in a fold', () => {
    const page = read('src/app/scan/page.tsx');
    const panel = read('src/components/scan/ScanPanel.tsx');
    expect(page).not.toContain('<CollectFlow');
    expect(page).not.toContain('<details');
    expect(panel.indexOf('<ScanHero />')).toBeGreaterThan(-1);
    expect(panel.indexOf('<ScanHero />')).toBeLessThan(panel.indexOf('<ScanStageCapture'));
    // The animation is now the pixel companion framed inside the camera panel; the hero keeps only the quest objective line.
    expect(read('src/components/scan/ScanHero.tsx')).not.toContain('<CollectFlow');
    expect(read('src/components/scan/ObservationPhotos.tsx')).toContain('data-scan-example');
  });
});

describe('consent provider text', () => {
  it('names only the configured provider, else stays neutral and truthful', () => {
    expect(consentBodyFor('plantid')).toContain('Plant.id');
    expect(consentBodyFor('plantid')).not.toContain('Pl@ntNet');
    expect(consentBodyFor('plantnet')).toContain('Pl@ntNet');
    expect(consentBodyFor('plantnet')).not.toContain('Plant.id');
    expect(consentBodyFor(undefined)).toBe(CONSENT_COPY.body);
    expect(configuredProviderName('plantid')).toMatch(/Plant\.id/);
    expect(configuredProviderName(undefined)).toBeNull();
  });
});

describe('outcomes', () => {
  it('each outcome has a distinct heading and none is earned except an authoritative new award', () => {
    const notices = KINDS.map((k) => outcomeNotice(k, { shelfEligible: true }));
    expect(new Set(notices.map((n) => n.heading)).size).toBe(KINDS.length);
    expect(notices.filter((n) => n.earned).map((n) => n.kind)).toEqual(['confirmed-new']);
  });
  it('retryable failures offer Retry; timeout says it checks first', () => {
    for (const k of ['rejected', 'offline', 'timeout'] as const) expect(outcomeNotice(k).nextLabel).toBe('Retry');
    expect(outcomeNotice('timeout').body).toMatch(/already recorded/);
  });
  it('unsupported offers the Seed Shelf only when eligible', () => {
    expect(outcomeNotice('unsupported', { shelfEligible: true }).next).toBe('shelf');
    expect(outcomeNotice('unsupported', { shelfEligible: false }).next).toBe('none');
    expect(outcomeNotice('unsupported', { shelfEligible: false }).nextLabel).toBeNull();
  });
  it('already_claimed and already_held are already-owned, not a new award', () => {
    expect(outcomeFromClaim({ ok: true, status: 'claimed' })).toBe('confirmed-new');
    expect(outcomeFromClaim({ ok: true, status: 'already_claimed' })).toBe('repeat');
    expect(outcomeFromClaim({ ok: true, status: 'already_held' })).toBe('repeat');
    expect(outcomeFromClaim({ ok: false, code: 'network' })).toBe('offline');
    expect(outcomeFromClaim({ ok: false, code: 'receipt_ineligible' })).toBe('weak');
    expect(outcomeFromClaim(null)).toBe('refused');
  });
  it('a refusal takes priority over a success', () => {
    expect(resolveOutcome({ refusal: 'refused', success: 'confirmed-new' })).toBe('refused');
    expect(resolveOutcome({ success: 'confirmed-new' })).toBe('confirmed-new');
    expect(resolveOutcome({})).toBeNull();
  });
  it('reconciles with durable state before replaying', () => {
    expect(reconcileBeforeReplay({ durable: 'claimed' })).toBe('already-owned');
    expect(reconcileBeforeReplay({ durable: 'held' })).toBe('already-owned');
    expect(reconcileBeforeReplay({ durable: 'unknown' })).toBe('hold');
    expect(reconcileBeforeReplay({ durable: 'none' })).toBe('replay');
  });
  it('renders a notice with data-earned only for the award', () => {
    expect(renderToStaticMarkup(<ScanOutcomeNotice kind="repeat" />)).toContain('data-earned="false"');
    expect(renderToStaticMarkup(<ScanOutcomeNotice kind="confirmed-new" />)).toContain('data-earned="true"');
    expect(renderToStaticMarkup(<ScanOutcomeNotice kind="pending" />)).toContain('aria-busy="true"');
  });
});

describe('duplicate-tap guard', () => {
  it('ignores a second tap while running and after success, but allows retry after failure', () => {
    const g = createSingleFlight();
    expect(g.begin('u1:s1:herb')).toBe(true);
    expect(g.begin('u1:s1:herb')).toBe(false);
    g.end('u1:s1:herb', false);
    expect(g.begin('u1:s1:herb')).toBe(true);
    g.end('u1:s1:herb', true);
    expect(g.begin('u1:s1:herb')).toBe(false);
    expect(g.begin('u2:s1:herb')).toBe(true);
  });
});

describe('review actions and wording', () => {
  it('offers None match, Try another angle, Retry and the counting rule, with no pressure to guess', () => {
    const html = renderToStaticMarkup(<ScanReviewActions onNoneMatch={() => {}} onAnotherAngle={() => {}} onRetry={() => {}} />);
    for (const t of ['None match', 'Try another angle', 'Retry', FIND_COUNTS_RULE, 'not an identification']) expect(html).toContain(t);
    expect(renderToStaticMarkup(<ScanReviewActions onNoneMatch={() => {}} onAnotherAngle={() => {}} />)).not.toContain('>Retry<');
  });
  it('no new copy makes a safety claim', () => {
    const copy = [
      ...KINDS.map((k) => JSON.stringify(outcomeNotice(k, { shelfEligible: true }))),
      FIND_COUNTS_RULE,
      LIBRARY_PATH.note,
      renderToStaticMarkup(<ScanCollectGate signedIn={false} />),
    ].join(' ');
    expect(copy).not.toMatch(new RegExp(['ed' + 'ible', 'safe ' + 'to', 'is ' + 'safe', 'for' + 'ag', 'medic' + 'in', 'cu' + 're'].join('|'), 'i'));
  });
  it('the duplicate level explanation and the word goal are gone from the scan header', () => {
    expect(read('src/components/scan/ScanGoal.tsx')).not.toMatch(/Daily scan goal|earns you XP/);
  });
});

describe('species consistency and motion', () => {
  it('the explainer uses ONE species (Dandelion) for sprite and card', () => {
    const flow = read('src/components/scan/CollectFlow.tsx');
    expect(flow).toContain("const START = EXAMPLE;");
    expect(flow).toContain("'taraxacum-officinale'");
    expect(flow).not.toContain('trifolium');
    expect(getPrintedCard('taraxacum-officinale')).toBeTruthy();
  });
  it('adds no animation: reduced motion is unaffected', () => {
    for (const f of ['ScanCollectGate', 'ScanReviewActions', 'ScanGoal']) {
      expect(read(`src/components/scan/${f}.tsx`)).not.toMatch(/animate-|animation|keyframes|transition-\[/);
    }
  });
  it('the module awards nothing and imports no progression', () => {
    expect(read('src/lib/scan-first-find.ts')).not.toMatch(/from '\.\/(herbdex-reducer|progression)'/);
  });
});
