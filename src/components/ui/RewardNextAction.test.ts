import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pickNextAction } from './RewardNextAction';
import type { NextAction } from '@/lib/first-quest-next';

const a = (kind: NextAction['kind'], href: string): NextAction => ({ kind, title: kind, detail: '', href });

describe('reward next action', () => {
  const actions = [a('learn', '/herbdex/x#card-mastery'), a('research', '/herbdex/research'), a('garden', '/garden')];
  it('offers only Field Research: learn, explore, scan and garden are already on the reward', () => {
    expect(pickNextAction(actions, '/herbdex/x#card-mastery')?.kind).toBe('research');
    expect(pickNextAction([a('learn', '/herbdex/x#card-mastery'), a('explore', '/scan'), a('garden', '/garden')], null)).toBeNull();
    expect(pickNextAction([a('research', '/herbdex/research')], '/herbdex/research')).toBeNull();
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
