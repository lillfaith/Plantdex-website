'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { PRINTED_DECK_SIZE } from '@/lib/deck';
import { ACHIEVEMENTS } from '@/lib/achievements';
import { progressForTask } from '@/lib/research';
import { fieldCardProgress } from '@/lib/field-cards';
import { homeCandidates, homeStateFor, homeWaiting, type HomeStateId } from '@/lib/profile-home-state';
import { nextStepFor } from '@/lib/mastery';
import { DuskScene } from './FirstTimeHome';
import { Insignia } from '../ui/Insignia';
import { PlantSprite } from '../PlantSprite';
import { recentFinds } from '@/lib/profile-stats';
import { getCollectibleCard } from '@/lib/deck';
import { GARDEN_STAGE_BY_MASTERY } from '@/lib/garden';

/**
 * Home for a player who has found at least one plant. The centerpiece is chosen by
 * `homeStateFor` (D2.2 priority rule) from records the app already holds; nothing here writes
 * progress, starts a timer or invents a task. The first-time state is `FirstTimeHome`.
 */
const WAITING_LABEL: Record<HomeStateId, string> = {
  new: '',
  firstDiscovery: '',
  mastery: 'Cards ready to master',
  learning: 'Cards ready to learn',
  research: 'Field Research in progress',
  collector: '',
};
const WAITING_HREF: Record<HomeStateId, string> = {
  new: '/scan',
  firstDiscovery: '/herbdex',
  mastery: '/herbdex',
  learning: '/herbdex',
  research: '/herbdex/research',
  collector: '/herbdex',
};

export function ReturningHome({ deck }: { deck?: ReactNode }) {
  const { state, progress, dailyTasks, standingTasks, world, discoveredCount } = useHerbdex();

  const activeTask = [...dailyTasks, ...standingTasks]
    .map((task) => progressForTask(task, world))
    .find((p) => !p.done && p.current > 0 ) ?? null;
  const researchActive = Boolean(activeTask);
  const input = { state, researchActive };
  const which = homeStateFor(input);
  const waiting = homeWaiting(input).filter((w) => w !== which).slice(0, 2);
  const { toLearn, toMaster } = homeCandidates(state);
  const fc = fieldCardProgress(progress.xp);
  const recent = recentFinds(state, 4);

  const earned = ACHIEVEMENTS.filter((a) => state.achievements[a.id]);
  const latestEarned = [...earned]
    .sort((a, b) => (state.achievements[b.id] ?? '').localeCompare(state.achievements[a.id] ?? ''))
    .slice(0, 6);

  let centre: ReactNode = null;
  let primary: { href: string; label: string } | null = null;

  if (which === 'firstDiscovery' || which === 'learning') {
    const herb = toLearn[0]!;
    primary = { href: `/herbdex/${herb.id}`, label: 'Learn its card' };
    centre = <DuskScene herb={herb} stage="sprout" tag={which === 'firstDiscovery' ? 'First find' : 'Ready to learn'} />;
  } else if (which === 'mastery') {
    const herb = toMaster[0]!;
    primary = { href: '/scan', label: 'Find it again' };
    centre = <DuskScene herb={herb} stage="growing" tag="Ready to master" />;
  } else if (which === 'research' && activeTask) {
    primary = { href: '/herbdex/research', label: 'Open Field Research' };
  } else {
    primary = null;
  }

  // The plant the headline names must be the plant the artwork shows: in the mastery state that is the card
  // ready to master, which is not necessarily the newest card still to learn.
  const lead = which === 'mastery' ? toMaster[0] : toLearn[0] ?? toMaster[0];
  const compound = which === 'firstDiscovery' ? lead?.back.compounds[0] : undefined;

  return (
    <section aria-labelledby="home-heading" data-returning-home={which} className="env-play mx-auto max-w-md px-1 pt-3 pb-4 text-left">
      {centre && <div className="-mx-5 mb-4 sm:mx-0">{centre}</div>}
      <p className="d2-eyebrow">{discoveredCount} of {PRINTED_DECK_SIZE} cards found</p>

      {which === 'firstDiscovery' && lead && (
        <>
          <h1 id="home-heading" className="d2-display mt-1">You found {lead.commonName}</h1>
          <p className="d2-body mt-2">
            {compound
              ? `Its card names ${compound} among its signature compounds. Read the card and pass its check to learn it.`
              : 'Read the card and pass its check to learn it.'}
          </p>
        </>
      )}
      {which === 'learning' && lead && (
        <>
          <h1 id="home-heading" className="d2-display mt-1">Learn {lead.commonName}</h1>
          <p className="d2-body mt-2">{nextStepFor('discovered')}</p>
        </>
      )}
      {which === 'mastery' && lead && (
        <>
          <h1 id="home-heading" className="d2-display mt-1">Master {lead.commonName}</h1>
          <p className="d2-body mt-2">{nextStepFor('learned')} Mastery needs a sighting you log yourself.</p>
        </>
      )}
      {which === 'research' && activeTask && (
        <>
          <h1 id="home-heading" className="d2-display mt-1">{activeTask.task.title}</h1>
          <p className="d2-body mt-2">{activeTask.task.description}</p>
          <ul className="d2-list mt-3">
            {activeTask.steps.map((s) => (
              <li key={s.step.id} className="d2-label flex justify-between py-2">
                <span>{s.step.label}</span>
                <span>{s.current} / {s.target}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {which === 'collector' && (
        <>
          <h1 id="home-heading" className="d2-display mt-1">Your collection</h1>
          <p className="d2-body mt-2">
            Nothing is waiting on a card right now. Head outside and photograph something growing to add to it.
          </p>
          {latestEarned.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-3" aria-label="Achievements you have earned">
              {latestEarned.map((a) => (
                <li key={a.id} className="flex w-16 flex-col items-center text-center">
                  <Insignia id={a.id} earned size="lg" />
                  <span className="d2-cap mt-1">{a.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="d2-cap mt-3">No achievements earned yet.</p>
          )}
        </>
      )}

      {primary ? (
        <Link href={primary.href} className="d2-btn d2-btn--primary mt-4">
          {primary.label}
        </Link>
      ) : (
        <Link href="/scan" className="d2-btn d2-btn--primary mt-4">
          Scan a plant
        </Link>
      )}

      {recent.length > 0 && (
        <div className="mt-5" data-home-companions="true">
          <h2 className="d2-eyebrow">Your companions</h2>
          <ul className="mt-2 flex items-end gap-2" aria-label="Your most recent finds">
            {recent.map((f) => {
              const h = getCollectibleCard(f.herbId);
              return h ? (
                <li key={f.herbId} className="min-w-0 flex-1 text-center">
                  <Link href={`/herbdex/${h.id}`} className="block">
                    <PlantSprite herbId={h.id} stage={GARDEN_STAGE_BY_MASTERY[f.stage]} fit alt="" className="w-full" />
                    <span className="d2-cap block truncate">{h.commonName}</span>
                  </Link>
                </li>
              ) : null;
            })}
          </ul>
        </div>
      )}

      {waiting.length > 0 && (
        <div className="mt-5">
          <h2 className="d2-eyebrow">Also waiting</h2>
          <ul className="d2-list mt-1">
            {waiting.map((w) => (
              <li key={w}>
                <Link href={WAITING_HREF[w]} className="d2-label flex min-h-11 items-center justify-between">
                  <span>{WAITING_LABEL[w]}</span>
                  <span aria-hidden="true">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5">
        <h2 className="d2-eyebrow">Progress</h2>
        <p className="d2-label mt-1">Level {progress.level} &middot; {progress.levelName}</p>
        <div className="d2-bar mt-1" role="progressbar" aria-label="Progress through this level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.fraction * 100)}>
          <i style={{ width: `${Math.round(progress.fraction * 100)}%` }} />
        </div>
        <p className="d2-cap mt-1">
          {progress.nextLevelXp !== null ? `${progress.xp} of ${progress.nextLevelXp} XP to the next level` : `${progress.xp} XP`}
          {fc.next ? ` · ${fc.remaining} XP to the next Field Card` : ''}
        </p>
      </div>

      {deck && <div className="mt-6">{deck}</div>}
    </section>
  );
}
