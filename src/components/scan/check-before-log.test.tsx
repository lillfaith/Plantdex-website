import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CheckBeforeLog } from './CheckBeforeLog';

const PANEL = readFileSync('src/components/scan/ScanPanel.tsx', 'utf8');
const CSS = readFileSync('src/components/scan/restore-lane2.css', 'utf8');

describe('check before you log', () => {
  it('asks a question about a companion silhouette and says nothing is recorded yet', () => {
    const html = renderToStaticMarkup(<CheckBeforeLog herb={{ id: 'taraxacum-officinale', commonName: 'Dandelion' }} />);
    expect(html).toContain('A new companion awaits');
    expect(html).toContain('Could this be Dandelion?');
    expect(html).toContain('Nothing is recorded until you confirm');
    expect(html).toContain('l2-await__sil');
  });

  it('renders nothing where there is no companion to silhouette', () => {
    expect(renderToStaticMarkup(<CheckBeforeLog herb={{ id: 'no-such-plant', commonName: 'Nothing' }} />)).toBe('');
  });

  it('is mounted once, only in the branch that already offers the explicit Check traits step', () => {
    expect(PANEL.match(/<CheckBeforeLog/g)).toHaveLength(1);
    const at = PANEL.indexOf('<CheckBeforeLog');
    const gate = PANEL.indexOf('!collectAllowed(sentChannel) || !user');
    const trait = PANEL.indexOf('Check traits');
    // After the identify-only / signed-out refusal branch, before the confirm entry it introduces.
    expect(gate).toBeGreaterThan(-1);
    expect(at).toBeGreaterThan(gate);
    expect(at).toBeLessThan(trait);
    // Never for a discovered card: that branch ("Already in your collection") sits earlier in the same chain.
    expect(PANEL.indexOf('Already in your collection')).toBeLessThan(at);
  });

  it('animates only a bounded number of times and honours reduced motion', () => {
    const block = CSS.slice(CSS.indexOf('"Check before you log"'));
    expect(block).not.toMatch(/infinite/);
    expect(block).toMatch(/prefers-reduced-motion: reduce[\s\S]*l2-await__sil/);
  });
});
