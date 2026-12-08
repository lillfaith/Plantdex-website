import Image from 'next/image';
import { assetPath } from '@/lib/asset-path';
import { ACHIEVEMENTS, getAchievement } from '@/lib/achievements';
import { getCollectibleCard } from '@/lib/deck';
import { stageForState } from '@/lib/garden';
import { HABITAT_LABEL } from '@/lib/habitat';
import { MASTERY_STAGE_LABEL, stageFor } from '@/lib/mastery';
import { titleLabel } from '@/lib/field-titles';
import type { ResolvedProfile } from '@/lib/player-profile';
import type { ProfileStats } from '@/lib/profile-stats';
import type { HerbdexState } from '@/lib/types';
import { PlantSprite } from '../PlantSprite';
import { Insignia } from '../ui/Insignia';
import { ProfileAvatar } from './ProfileAvatar';

/**
 * The Field Pass: an ivory passport assembled from records the game already holds (D2.2).
 * Title and level are separate facts: the title is a chosen cosmetic, the level is derived XP.
 * Nothing is stored or awarded here. Text is ink on ivory (`d2-editorial`), never lavender.
 */
export function FieldPass({
  profile,
  stats,
  state,
  onCustomize,
}: {
  profile: ResolvedProfile;
  stats: ProfileStats;
  state: HerbdexState;
  onCustomize: () => void;
}) {
  const { progress } = stats;
  const avatarHerb = profile.avatarHerbId ? getCollectibleCard(profile.avatarHerbId) : undefined;
  const sidekick = profile.sidekickHerbId ? getCollectibleCard(profile.sidekickHerbId) : undefined;
  const featured = profile.featuredHerbId ? getCollectibleCard(profile.featuredHerbId) : undefined;
  const habitatName = stats.topHabitat ? HABITAT_LABEL[stats.topHabitat.habitat] : undefined;
  const title = profile.title ? titleLabel(profile.title, state, habitatName) : null;
  const featuredStage = featured ? stageFor(state, featured.id) : null;
  const nextBadge = ACHIEVEMENTS.find((a) => !state.achievements[a.id]);
  const pct = Math.round(progress.fraction * 100);

  return (
    <section aria-labelledby="field-pass-heading" data-field-pass="true">
      <div className="d2-frame">
        <div className="d2-editorial env-learn">
          <div className="d2-eyebrow flex justify-between">
            <span>Field Pass</span>
            <span>Plantdex</span>
          </div>

          <div className="mt-3 flex items-center gap-4">
            <ProfileAvatar
              herbId={profile.avatarHerbId}
              herbName={avatarHerb?.commonName}
              frame={profile.frame}
              stage={(profile.avatarHerbId && stageForState(state, profile.avatarHerbId)) || 'flowering'}
              size="lg"
            />
            <div className="min-w-0">
              <h2 id="field-pass-heading" className="d2-title break-words">
                {profile.displayName ?? 'Unnamed'}
              </h2>
              {title && (
                <p className="d2-label mt-1 inline-block bg-plum-950 px-2 py-1 text-gold-300">{title}</p>
              )}
              <p className="d2-cap mt-1">
                {profile.frame.name}
                {avatarHerb ? ` · Avatar: ${avatarHerb.commonName}` : ''}
              </p>
            </div>
          </div>

          {(featured || sidekick) && (
            <div className="mt-4 flex gap-3 bg-ivory-2 p-3" style={{ background: 'var(--d2-ivory-2)' }}>
              {featured && (
                <div className="w-[42%] shrink-0">
                  <Image
                    src={assetPath(featured.thumb)}
                    alt={`The ${featured.commonName} card`}
                    width={400}
                    height={560}
                    className="block h-auto w-full rounded-lg"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                {featured && (
                  <>
                    <p className="d2-eyebrow">Signature plant</p>
                    <p className="d2-section break-words">{featured.commonName}</p>
                    <p className="d2-cap">
                      No. {String(featured.cardNumber).padStart(2, '0')}
                      {featuredStage ? ` · ${MASTERY_STAGE_LABEL[featuredStage]}` : ''}
                    </p>
                  </>
                )}
                {sidekick && (
                  <div className="mt-3">
                    <p className="d2-eyebrow">Companion</p>
                    <p className="d2-label break-words">{sidekick.commonName}</p>
                    <PlantSprite
                      herbId={sidekick.id}
                      stage={stageForState(state, sidekick.id) ?? 'sprout'}
                      fit
                      alt=""
                      className="mt-1 w-24"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="d2-section">
                Level {progress.level} &middot; {progress.levelName}
              </p>
              <p className="d2-cap">{progress.xp.toLocaleString()} XP</p>
            </div>
            <div className="d2-bar mt-1" role="progressbar" aria-label="Progress through this level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <p className="d2-cap mt-1">
              {progress.nextLevelXp !== null
                ? `${(progress.nextLevelXp - progress.xp).toLocaleString()} XP to the next level · `
                : ''}
              {stats.discovered} discovered &middot; {stats.learned} learned &middot; {stats.mastered} mastered of {stats.deckSize}
            </p>
          </div>

          {nextBadge && (
            <div className="mt-4 flex items-center gap-3 border-t border-plum-950/20 pt-3" data-pass-next-insignia="true">
              <Insignia id={nextBadge.id} earned={false} size="lg" />
              <div className="min-w-0">
                <p className="d2-eyebrow">Next insignia</p>
                <p className="d2-label break-words">{nextBadge.name}</p>
                <p className="d2-cap">{nextBadge.description}</p>
              </div>
            </div>
          )}

          {profile.pinnedAchievementIds.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-4" aria-label="Pinned achievements">
              {profile.pinnedAchievementIds.map((id) => (
                <li key={id} className="flex w-20 flex-col items-center text-center">
                  <Insignia id={id} earned size="lg" />
                  <span className="d2-cap mt-1">{getAchievement(id)?.name ?? id}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <button type="button" onClick={onCustomize} className="d2-btn d2-btn--secondary mt-3">
        Customize pass
      </button>
    </section>
  );
}
