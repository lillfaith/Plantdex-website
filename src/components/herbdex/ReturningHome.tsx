'use client';

import './returning-home.css';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { overallProgress } from '@/lib/collection-progress';
import { fieldCardProgress } from '@/lib/field-cards';
import { homeCandidates, homeStateFor, homeWaiting, type HomeStateId } from '@/lib/profile-home-state';
import { nextStepFor } from '@/lib/mastery';
import Image from 'next/image';
import { assetPath } from '@/lib/asset-path';
import { PixelIsland } from '../game/PixelIsland';
import { stageForState } from '@/lib/garden';
import { PlantSprite } from '../PlantSprite';
import { WhileAwayPanel } from '../while-away/WhileAwayPanel';
import { whileAwayMode } from '@/lib/while-away/flag';
import { useActiveQuest } from '@/components/quests/useActiveQuest';
import { QuestChip } from '@/components/quests/QuestChip';
import { recentFinds } from '@/lib/profile-stats';
import { CardOfTheDay } from '@/components/coins/CardOfTheDay';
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
  research: '',
  collector: '',
};
const WAITING_HREF: Record<HomeStateId, string> = {
  new: '/scan',
  firstDiscovery: '/herbdex',
  mastery: '/herbdex',
  learning: '/herbdex',
  research: '/herbdex',
  collector: '/herbdex',
};

export function ReturningHome({ deck }: { deck?: ReactNode }) {
  const { state, progress } = useHerbdex();
  // TEST: with the While You Were Away feed on, the objective card is tightened so "Find it again" stays above the nav.
  const compact = whileAwayMode() !== 'off';
  // The active quest (flag-gated by the Georgia preview gate): a chip in the Ready to Master header, or a compact row when there is no mastery card.
  const quest = useActiveQuest();
  // Every collectible card (Collection 01 plus any active expansion); equals the printed 45 in a default build.
  const found = overallProgress(state);

  // Field Research is not a Home state: it lives under Explore -> Research. The Home choice is mastery, the trail, or a plain scan.
  const input = { state, researchActive: false };
  const which = homeStateFor(input);
  const waiting = homeWaiting(input).filter((w) => w !== which).slice(0, 2);
  const { toLearn, toMaster } = homeCandidates(state);
  const fc = fieldCardProgress(progress.xp);
  const recent = recentFinds(state, 4);

  let primary: { href: string; label: string };
  if (which === 'firstDiscovery') primary = { href: `/herbdex/${toLearn[0]!.id}`, label: 'Learn its card' };
  else if (which === 'mastery') primary = { href: '/scan', label: `Master ${toMaster[0]!.commonName}` };
  else if (which === 'learning') primary = { href: `/herbdex/${toLearn[0]!.id}`, label: `Learn ${toLearn[0]!.commonName}` };
  else if (quest) primary = { href: quest.resumeHref, label: 'Continue Georgia Trail' };
  else primary = { href: '/scan', label: 'Find a plant' };

  // The plant the headline names must be the plant the artwork shows: in the mastery state that is the card
  // ready to master, which is not necessarily the newest card still to learn.
  const lead = which === 'mastery' ? toMaster[0] : which === 'firstDiscovery' || which === 'learning' ? toLearn[0] : undefined;
  const compound = which === 'firstDiscovery' ? lead?.back.compounds[0] : undefined;
  const tag = which === 'firstDiscovery' ? 'First find' : which === 'mastery' ? 'Ready to master' : which === 'learning' ? 'Ready to learn' : quest ? 'Georgia Habitat Trail' : null;
  const pct = Math.round(progress.fraction * 100);

  return (
    <section aria-labelledby="home-heading" data-returning-home={which} className="mx-auto mt-6 max-w-md text-left">
      {/* Level + one compact gradient bar (the original look); every figure from `progress`. */}
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-lg font-extrabold text-violet-50">{progress.levelName}</p>
          <span className="rh-lv tabular-nums">Lv. {progress.level}</span>
        </div>
        <div className="rh-xp mt-2" role="progressbar" aria-label="Progress through this level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <i className="path-fill" style={{ '--fill': `${progress.xp > 0 ? Math.max(pct, 3) : pct}%` } as React.CSSProperties} />
        </div>
        <p className="rh-xptext mt-1 text-sm text-violet-200">
          {progress.nextLevelXp !== null ? `${progress.xp.toLocaleString()} / ${progress.nextLevelXp.toLocaleString()} XP` : `${progress.xp.toLocaleString()} XP`}
          {' \u00b7 '}{found.discovered} of {found.total} cards found
        </p>
      </div>

      {/* TEST pilot (flag NEXT_PUBLIC_WHILE_AWAY, off by default): the latest update, directly under the progress row. */}
      <WhileAwayPanel />

      {/* ONE contextual next objective, with its card and its companion. */}
      <div className={compact ? 'rh-card rh-rise mt-3 !p-3' : 'rh-card rh-rise mt-3'}>
        {/* The trail chip is a secondary link whenever a card action is featured; it wraps to its own line if the header is too narrow. */}
        {quest && lead ? (
          <div className="-my-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <p className="rh-tag">{tag}</p>
            <QuestChip quest={quest} />
          </div>
        ) : tag ? (
          <p className="rh-tag">{tag}</p>
        ) : null}
        {lead ? (
          <div className={`rh-thumbrow grid items-center ${compact ? 'mt-1 !gap-2 !grid-cols-[5.5rem_minmax(0,1fr)]' : 'mt-2 gap-3'}`}>
{which === 'firstDiscovery' || which === 'learning' ? (
              <Link href={`/herbdex/${lead.id}`} aria-label={`Open ${lead.commonName} card`} className="block rounded-[var(--radius-card)]">
                            <Image src={assetPath(lead.thumb)} alt={`The ${lead.commonName} card`} width={400} height={560} className="card-frame h-auto w-full -rotate-2 overflow-hidden rounded-[var(--radius-card)] shadow-card-lift" />
              </Link>
            ) : (
                          <Image src={assetPath(lead.thumb)} alt={`The ${lead.commonName} card`} width={400} height={560} className="card-frame h-auto w-full -rotate-2 overflow-hidden rounded-[var(--radius-card)] shadow-card-lift" />
            )}
            <div className={compact ? 'rh-art relative min-w-0 !max-w-[7.25rem]' : 'rh-art relative min-w-0'}>
              <span aria-hidden="true" className="pointer-events-none absolute -inset-x-3 -top-3 bottom-4 bg-[radial-gradient(closest-side,rgba(255,226,140,0.45),rgba(255,159,207,0.14)_62%,transparent_76%)]" />
              <div className="relative z-10 -mb-[20%] w-[120%] -translate-x-[8%] drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]">
                <PlantSprite herbId={lead.id} stage={GARDEN_STAGE_BY_MASTERY[which === 'mastery' ? 'learned' : 'discovered']} fit alt={`Pixel-art portrait of ${lead.commonName}`} />
              </div>
              <PixelIsland className="relative z-0" />
            </div>
          </div>
        ) : null}

        {which === 'firstDiscovery' && lead && (
          <>
            <h2 id="home-heading" className="font-display mt-2 text-xl leading-tight font-extrabold text-violet-50">You found {lead.commonName}</h2>
            <p className="rh-body mt-1 text-sm leading-relaxed text-violet-200">
              {compound
                ? `Its card names ${compound} among its signature compounds. Read the card and pass its check to learn it.`
                : 'Read the card and pass its check to learn it.'}
            </p>
          </>
        )}
        {which === 'learning' && lead && (
          <>
            <h2 id="home-heading" className="font-display mt-1 text-xl leading-tight font-extrabold text-violet-50">{lead.commonName}</h2>
            <p className="rh-body mt-0.5 text-sm leading-relaxed text-violet-200">{nextStepFor('discovered')}</p>
          </>
        )}
        {which === 'mastery' && lead && (
          <>
            {compact ? (
              <>
                <h2 id="home-heading" className="font-display mt-1 text-xl leading-tight font-extrabold text-violet-50">{lead.commonName}</h2>
                <p className="rh-body mt-0.5 text-sm leading-relaxed text-violet-200">Find and log {lead.commonName} again to master this card.</p>
              </>
            ) : (
              <>
                <h2 id="home-heading" className="font-display mt-2 text-xl leading-tight font-extrabold text-violet-50">{lead.commonName}</h2>
                <p className="rh-body mt-1 text-sm leading-relaxed text-violet-200">{nextStepFor('learned')} Mastery needs a sighting you log yourself.</p>
              </>
            )}
          </>
        )}
        {!lead && (
          <>
            <h2 id="home-heading" className="font-display mt-1 text-xl leading-tight font-extrabold text-violet-50">
              {quest ? `${quest.done} of ${quest.total} trail stops complete` : 'Your collection'}
            </h2>
            <p className="rh-body mt-0.5 text-sm leading-relaxed text-violet-200" data-home-fallback={quest ? 'trail' : 'scan'}>
              {quest
                ? quest.next ? `Next stop: ${quest.next.label}.` : 'Every stop has a plant.'
                : 'Photograph a plant to start your next find.'}
            </p>
          </>
        )}

        <Link href={primary.href} className={`rh-btn !min-h-12 ${compact ? 'mt-2' : 'mt-3'}`}>
          {primary.label}
        </Link>
      </div>

      {/* Secondary to the objective above: compact, directly beneath it. */}
      <CardOfTheDay className="mt-4" />

      {recent.length > 0 && (
        <div className="mt-5" data-home-companions="true">
          <h2 className="rh-tag">Your companions</h2>
          <ul className="mt-2 flex items-end gap-2" aria-label="Your most recent finds">
            {recent.map((f) => {
              const h = getCollectibleCard(f.herbId);
              return h ? (
                <li key={f.herbId} className="min-w-0 flex-1 text-center">
                  <Link href={`/herbdex/${h.id}`} className="block">
                    <PlantSprite herbId={h.id} stage={stageForState(state, h.id) ?? undefined} fit alt="" className="w-full" />
                    <span className="block text-[0.8rem] leading-tight font-semibold text-violet-200 [overflow-wrap:anywhere]">{h.commonName}</span>
                  </Link>
                </li>
              ) : null;
            })}
          </ul>
        </div>
      )}

      {/* ONE upcoming milestone, from the same ladder the Field Card panel reads. */}
      {fc.next && (
        <p className="mt-4 text-center text-sm text-violet-200" data-home-milestone="true">
          <span aria-hidden="true" className="text-gold-400">&#9670;</span> {fc.remaining.toLocaleString()} XP to your next Field Card
        </p>
      )}

      {waiting.length > 0 && (
        <ul className="panel mt-4 divide-y divide-violet-700/40 px-4">
          {waiting.map((w) => (
            <li key={w}>
              <Link href={WAITING_HREF[w]} className="flex min-h-11 items-center justify-between text-sm font-semibold text-violet-100">
                <span>{WAITING_LABEL[w]}</span>
                <span aria-hidden="true">&rsaquo;</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {deck && <div className="mt-6">{deck}</div>}
    </section>
  );
}
