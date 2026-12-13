'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { whatsNext, type NextAction } from '@/lib/first-quest-next';

/** TEST flag: one quiet "next" link under the discovery reward. Off unless set to 'on'. */
export function rewardNextActionOn(): boolean {
  return process.env.NEXT_PUBLIC_REWARD_NEXT_ACTION === 'on';
}

const bare = (href: string) => href.split('#')[0]!;

/**
 * The first suggested step that is not already the reward's own button. `whatsNext` leads with "learn this card" for a
 * fresh find, which is exactly what the primary button says, so repeating it would be noise; the useful extra is the
 * step after it. Pure, so it is tested without a render.
 */
export function pickNextAction(actions: readonly NextAction[], primaryHref: string | null): NextAction | null {
  // Only a step the reward does not already offer: "explore" and "scan" say the same thing as "Keep looking around", and
  // "garden" is the "Visit my Garden" button beside it. What is left is Field Research.
  return actions.find((a) => a.kind === 'research' && (!primaryHref || bare(a.href) !== bare(primaryHref))) ?? null;
}

/**
 * Reads the collection and writes nothing: no XP, no record, no timer. The choice is `first-quest-next.ts`; this only draws
 * one link. It is a link and never a button, so it cannot be mistaken for the reward's primary action.
 */
export function RewardNextAction({ herbId, primaryHref, onNavigate }: { herbId: string; primaryHref: string | null; onNavigate?: () => void }) {
  const { state, world, dailyTasks, standingTasks } = useHerbdex();
  const tasks = useMemo(() => [...dailyTasks, ...standingTasks], [dailyTasks, standingTasks]);
  const action = useMemo(() => {
    const result = whatsNext({ herbId, state, world, tasks });
    return result ? pickNextAction(result.actions, primaryHref) : null;
  }, [herbId, state, world, tasks, primaryHref]);
  if (!rewardNextActionOn() || !action) return null;
  return (
    <p className="mt-2 text-center text-xs text-violet-300" data-reward-next-action>
      Next:{' '}
      <Link href={action.href} onClick={onNavigate} className="font-semibold text-violet-100 underline underline-offset-2 hover:text-white">
        {action.title}
      </Link>
    </p>
  );
}
