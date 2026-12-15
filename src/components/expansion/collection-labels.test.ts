import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

/*
 * THREE DIFFERENT NUMBERS, THREE DIFFERENT PLACES. The header used to print "3 / 45 Collected" beside
 * "Plantdex Collection 01 · 3/45", "Expansion · 0/80" and "3 of 125 across all collectible cards", which
 * read as four versions of one figure. Collection 01's count is the header stat, the Expansion's is its
 * own link and section, and the overall total is one labelled pill that no set count resembles.
 */
describe('collection counts are distinct', () => {
  const bar = read('src/components/expansion/ExpansionSection.tsx');
  const header = read('src/components/herbdex/CollectionHeader.tsx');

  it('has no separate "All collectible cards" line; the header stats carry the overall total', () => {
    expect(bar).not.toMatch(/All collectible cards/);
    expect(bar).not.toMatch(/across all collectible cards/);
  });

  it('does not repeat Collection 01\'s count in the jump bar', () => {
    expect(bar).toMatch(/\(active set\)/);
    expect(bar).toMatch(/expansion \? `\$\{r\.collection\.name\} \\u00b7 \$\{r\.discovered\}\/\$\{r\.total\}` : `\$\{r\.collection\.shortName\} \(active set\)`/);
  });

  it('shows Collected, Learned and Mastered out of the overall total, from overallProgress', () => {
    expect(header).toMatch(/overallProgress\(state\)/);
    expect(header).toMatch(/value=\{`\$\{overall\.discovered\} \/ \$\{overall\.total\}`\}/);
    expect(header).toMatch(/value=\{`\$\{overall\.learned\} \/ \$\{overall\.total\}`\}/);
    expect(header).toMatch(/value=\{`\$\{overall\.mastered\} \/ \$\{overall\.total\}`\}/);
  });
});

describe('local progress reminder', () => {
  const src = read('src/components/auth/LocalProgressNotice.tsx');
  it('is one short line, one primary button and a plain Not now', () => {
    expect(src).toMatch(/Saved on this device only\. An account keeps your finds safe\./);
    expect(src).toMatch(/Create account\s*</);
    expect(src).toMatch(/Not now/);
    expect(src).not.toMatch(/Create an account\s*<\/Link>/);
  });
  it('keeps its dismissal storage key and the three-find threshold', () => {
    expect(src).toMatch(/plantdex\.local-progress-notice-dismissed\.v1/);
    expect(src).toMatch(/DISCOVERIES_BEFORE_NUDGE = 3/);
  });
});
