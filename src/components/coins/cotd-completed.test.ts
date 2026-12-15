import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const box = readFileSync('src/components/coins/CardOfTheDay.tsx', 'utf8');
const css = readFileSync('src/components/coins/cotd.css', 'utf8');
const globals = readFileSync('src/app/globals.css', 'utf8');

describe('the completed Card of the Day', () => {
  it('shows a gold check, what was earned, and the countdown to the next challenge', () => {
    expect(box).toContain('data-testid="cotd-check"');
    expect(box).toContain('Completed today');
    expect(box).toContain('data-testid="cotd-earned"');
    expect(box).toContain("'Next challenge in'");
    expect(box).toContain('formatCountdownShort(info.resetsAt - now)'); // the server's own reset, the same instant the pick and the payout roll over
  });
  it('draws the check as an SVG (a check glyph renders as emoji on some phones)', () => {
    expect(box).not.toMatch(/✓|✔|✅/);
  });
  it('the celebration is a one-shot, once per day per session, and never loops', () => {
    expect(css).not.toMatch(/infinite/);
    expect((css.match(/animation: cotd-[a-z]+ [^;]*\b1 both/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(box).toContain('sessionStorage');
    expect(box).toContain('useState(() => info.completed && !celebratedToday(info.day))');
  });
  it('every animation is switched off under reduced motion', () => {
    const reduced = globals.slice(globals.indexOf('.stage-grow,\n  .pip-ready'));
    for (const c of ['.cotd-done', '.cotd-check', '.cotd-spark']) expect(reduced.slice(0, 400)).toContain(c);
  });
  it('advertises only what the server pays: the reward line needs payouts on, and the XP needs the server to send it', () => {
    expect(box).toContain('info.payoutsEnabled');
    expect(box).toContain('(info.xpReward ?? 0) > 0');
  });
});
