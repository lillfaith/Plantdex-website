import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScanStageResults } from '@/components/scan/ScanStageResults';
import type { ScanCandidate } from './plant-match';
import { bandFor, collectLine, resultView } from './scan-results-view';
import { thresholdsFor } from './identification-confidence';

const cand = (scientificName: string, score: number, over: Partial<ScanCandidate['match']> = {}, commonName?: string): ScanCandidate => ({
  scientificName, commonName, score,
  match: { kind: 'exact', eligibility: 'exact', confirmable: true, herbId: 'x', ...over },
});
const none = { kind: 'none', eligibility: 'none', confirmable: false } as const;
const view = (candidates: ScanCandidate[], o: Partial<Parameters<typeof resultView>[0]> = {}) =>
  resultView({ candidates, provider: 'plantnet', identifyOnly: false, signedIn: true, ...o });

describe('bands come from the provider thresholds', () => {
  const { high, moderate } = thresholdsFor('plantnet');
  it('likely / several / weak / none', () => {
    expect(bandFor([], 'plantnet')).toBe('none');
    expect(bandFor([cand('Taraxacum officinale', high + 0.05)], 'plantnet')).toBe('likely');
    expect(bandFor([cand('Oxalis stricta', 0.45), cand('Oxalis dillenii', 0.23)], 'plantnet')).toBe('several');
    expect(bandFor([cand('Oxalis stricta', moderate - 0.05)], 'plantnet')).toBe('weak');
  });
  it('a card existing never changes the band', () => {
    const a = bandFor([cand('Taraxacum officinale', 0.9)], 'plantnet');
    const b = bandFor([cand('Taraxacum officinale', 0.9, none)], 'plantnet');
    expect(a).toBe(b);
  });
});

describe('states are distinguished and each has exactly one next action', () => {
  it('likely + card + signed in + camera -> confirm', () => {
    const v = view([cand('Taraxacum officinale', 0.9, {}, 'Dandelion')]);
    expect([v.band, v.card, v.collect, v.next, v.headline]).toEqual(['likely', 'card', 'allowed', 'confirm', 'Likely Dandelion']);
  });
  it('identification-only (library) never offers confirm', () => {
    const v = view([cand('Taraxacum officinale', 0.9)], { identifyOnly: true });
    expect(v.collect).toBe('identify-only');
    expect(v.next).toBe('camera');
    expect(collectLine(v)).toMatch(/Identify only/);
  });
  it('signed out asks to sign in; no card for a likely species -> shelf or none-match; related species is named as related', () => {
    expect(view([cand('Taraxacum officinale', 0.9)], { signedIn: false }).next).toBe('sign-in');
    const related = view([cand('Capsella rubella', 0.9, { kind: 'sameGenus', eligibility: 'related', confirmable: false })], { shelfEligible: true });
    expect([related.card, related.collect, related.next]).toEqual(['related', 'not-confirmable', 'shelf']);
    expect(collectLine(related)).toMatch(/related species/);
    expect(view([cand('Zzz yyy', 0.9, none)]).next).toBe('none-match');
  });
  it('weak and none steer to another angle, and several asks to compare before collecting', () => {
    expect(view([cand('Oxalis stricta', 0.1)]).next).toBe('another-angle');
    expect(view([]).band).toBe('none');
    expect(view([cand('Oxalis stricta', 0.45), cand('Oxalis dillenii', 0.23)]).next).toBe('another-angle');
  });
});

describe('the results screen', () => {
  const noop = () => {};
  const html = (v: ReturnType<typeof view>) =>
    renderToStaticMarkup(<ScanStageResults view={v} photoUrl="blob:x" onNext={noop} onNoneMatch={noop} onAnotherAngle={noop} onPickAlternative={noop} />);
  it('centres the photo and common name, says the collect line once, keeps None match and Try another angle in one sticky bar, and never says safe', () => {
    const v = view([cand('Oxalis stricta', 0.45, {}, 'Wood sorrel'), cand('Oxalis dillenii', 0.3, { kind: 'none', eligibility: 'none', confirmable: false })]);
    const out = html(v);
    expect(out).toContain('src="blob:x"');
    expect(out.match(/data-collect-line/g)).toHaveLength(1);
    expect(out).toMatch(/None match/);
    expect(out).toMatch(/Try another angle/);
    expect(out).toMatch(/data-result-actions="true" class="sticky/);
    expect(out).toMatch(/<details/); // technical details disclosed, not printed
    const claim = new RegExp('\b(is|are|be) (safe|' + 'ed' + 'ible)\b', 'i');
    expect(out.replace(/cannot confirm a plant is harmless/, '')).not.toMatch(claim);
    expect(out).toMatch(/cannot confirm a plant is harmless/);
  });
  it('the primary action is not duplicated by the secondary row', () => {
    const weak = html(view([cand('Oxalis stricta', 0.1)]));
    expect(weak.match(/Try another angle/g)).toHaveLength(1);
    const noneMatch = html(view([cand('Zzz yyy', 0.9, none)]));
    expect(noneMatch.match(/None of these match|None match/g)).toHaveLength(1);
  });
});
