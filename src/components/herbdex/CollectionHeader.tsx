'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePrevious } from '@/lib/use-previous';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useProfileStore } from '@/lib/profile-store';
import { resolveProfile } from '@/lib/player-profile';
import { titleLabel } from '@/lib/field-titles';
import { stageForState } from '@/lib/garden';
import { CURRENT_COLLECTION } from '@/lib/collection';
import { overallProgress } from '@/lib/collection-progress';
import { progressionSubtext } from '@/lib/progression-track';
import { XpMilestones } from '../game/XpMilestones';
import { FieldCardNextLine, FieldCardUnlockNotice } from './FieldCardAccess';
import { CountUp } from './CountUp';
import { ProfileAvatar } from '../profile/ProfileAvatar';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { PixelIcon } from './HerbalVisuals';
import { illustration, traitBadge } from '@/lib/pixel-icons';

/**
 * The top of the collection: who you are, how far along, what you hold, what you have earned.
 *
 * Every number comes from `useHerbdex()`, exactly as `ProgressHeader` read them: no XP or
 * level threshold lives here, and the profile fields are the already-validated
 * `resolveProfile` output. Nothing is stored and nothing new is awarded.
 */
export function CollectionHeader() {
  const { progress, discoveredCount, deckSize, state, ready } =
    useHerbdex();
  const { profile: stored } = useProfileStore();
  const profile = useMemo(() => resolveProfile(stored, state), [stored, state]);
  const previousXp = usePrevious(progress.xp);

  const pct = Math.round(progress.fraction * 100);
  const title = profile.title ? titleLabel(profile.title, state) : progress.levelName;
  const overall = overallProgress(state);
  const collectionComplete = ready && deckSize > 0 && discoveredCount >= deckSize;

  return (
    <section aria-labelledby="progress-heading" className="space-y-2.5">
      <h2 id="progress-heading" className="sr-only">
        Your progress
      </h2>

      {/* ── Identity ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Link href="/profile" aria-label="Open your field naturalist card" className="shrink-0">
          <ProfileAvatar
            herbId={profile.avatarHerbId}
            herbName={undefined}
            frame={profile.frame}
            stage={
              (profile.avatarHerbId && stageForState(state, profile.avatarHerbId)) || 'flowering'
            }
            size="sm"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <div className="min-w-[min(100%,8rem)] flex-1">
              <p className="font-display text-lg leading-tight font-extrabold text-violet-50">
                {profile.displayName ?? 'Field Naturalist'}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-gold-300">
                <PlantdexIcon name="laurel" className="text-sm" aria-hidden="true" />
                <span className="min-w-0 break-words">{title}</span>
              </p>
            </div>
            <span className="shrink-0 rounded-full border-2 border-gold-500/80 bg-plum-900/70 px-2.5 py-0.5 text-sm font-extrabold text-gold-200 tabular-nums">
              Lv. {progress.level}
            </span>
          </div>
        </div>
      </div>

      <div>
        <div className="relative">
          <div
            className="relative h-5 overflow-hidden rounded-full bg-plum-950/80 ring-2 ring-violet-400/60"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={
              progress.nextLevelXp === null
                ? 'Maximum level reached'
                : `${pct}% of the way to level ${progress.level + 1}`
            }
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-gold-500 to-pink-accent transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(pct, discoveredCount > 0 ? 2 : 0)}%` }}
            />
            <p className="absolute inset-y-0 right-6 flex items-center text-xs font-extrabold text-violet-50 tabular-nums">
              <CountUp from={previousXp} to={progress.xp} durationMs={900} />
              {progress.nextLevelXp !== null && (
                <span>&nbsp;/ {progress.nextLevelXp.toLocaleString()}</span>
              )}
              &nbsp;XP
            </p>
          </div>
          <XpMilestones progress={progress} />
        </div>
        <p className="mt-1 text-[0.8rem] leading-snug text-violet-200" data-xp-next="true">{progressionSubtext(progress)}</p>
        <FieldCardNextLine />
        <FieldCardUnlockNotice />
        {ready && progress.xp === 0 && (
          <p className="sr-only">
            Earn XP by finding and learning plants. Higher levels unlock digital Field
            Cards.
          </p>
        )}
      </div>

      {/* ── What you hold ───────────────────────────────────────────── */}
      <dl className="grid grid-cols-3 divide-x divide-violet-500/40">
        <Stat
          icon={<PixelIcon uri={illustration('cards')} size={24} />}
          value={`${overall.discovered} / ${overall.total}`}
          label="Collected"
        />
        <Stat
          icon={<PixelIcon uri={illustration('leaf')} size={24} />}
          value={`${overall.learned} / ${overall.total}`}
          label="Learned"
        />
        <Stat
          icon={<PixelIcon uri={traitBadge('star')} size={24} />}
          value={`${overall.mastered} / ${overall.total}`}
          label="Mastered"
        />
      </dl>
      <p className="sr-only">
        Found &rarr; learned &rarr; found again &rarr; mastered.
      </p>

      {collectionComplete && (
        <div className="rounded-xl border border-gold-500/60 bg-gold-500/[0.1] p-4 text-center">
          <p aria-hidden="true" className="flex justify-center text-3xl text-gold-400">
            <PlantdexIcon name="laurel" />
          </p>
          <p className="font-display mt-1 text-base font-extrabold text-gold-plate">
            {CURRENT_COLLECTION.shortName} complete
          </p>
          <p className="mt-1 text-sm text-violet-200">
            All {deckSize} plants in the original deck, found in the real world.
          </p>
          <p className="mt-2 text-xs text-violet-400">More pages to fill someday.</p>
        </div>
      )}
    </section>
  );
}

function Stat({ icon, value, label, hint }: { icon: React.ReactNode; value: string; label: string; hint?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 px-1">
      {icon}
      <div className="min-w-fit">
        <dd className="text-base leading-none font-extrabold text-violet-50 tabular-nums">{value}</dd>
        <dt className="mt-0.5 text-[0.72rem] leading-tight text-violet-200">{label}
          {hint && <span className="sr-only"> {hint}</span>}
        </dt>
      </div>
    </div>
  );
}
