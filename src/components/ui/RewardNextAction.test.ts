import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pickNextAction } from './RewardNextAction';
import type { NextAction } from '@/lib/first-quest-next';

const a = (kind: NextAction['kind'], href: string): NextAction => ({ kind, title: kind, detail: '', href });

describe('reward next action', () => {
  const actions = [a('learn', '/herbdex/x#card-mastery'), a('research', '/herbdex/research'), a('garden', '/garden')];
  it('skips the step the primary button already offers (ignoring the hash)', () => {
    expect(pickNextAction(actions, '/herbdex/x#card-mastery')?.kind).toBe('research');
    expect(pickNextAction(actions, '/herbdex/x')?.kind).toBe('research');
  });
  it('takes the first step when the primary is elsewhere, and null when there is none', () => {
    expect(pickNextAction(actions, '/scan')?.kind).toBe('learn');
    expect(pickNextAction([], null)).toBeNull();
  });
  it('is flag-gated, read-only and mounted once in the celebration', () => {
    const src = readFileSync(join(__dirname, 'RewardNextAction.tsx'), 'utf8');
    expect(src).toContain("process.env.NEXT_PUBLIC_REWARD_NEXT_ACTION === 'on'");
    expect(src).not.toMatch(/discover\(|learn\(|reconcile|localStorage|track\(/);
    expect(src).not.toContain('<button');
    const cel = readFileSync(join(__dirname, '../herbdex/DiscoveryCelebration.tsx'), 'utf8');
    expect(cel.match(/<RewardNextAction /g)?.length).toBe(1);
  });
});
