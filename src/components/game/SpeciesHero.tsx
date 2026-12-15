'use client';

import type { Herb } from '@/lib/types';
import type { MasteryStage } from '@/lib/mastery';
import { MASTERY_STAGE_LABEL, MASTERY_STAGES } from '@/lib/mastery';
import { traitLabel } from '@/lib/trait-labels';
import { findTerm } from '@/lib/glossary';
import { growCtaLabel } from '@/lib/grow-track';
import Link from 'next/link';
import { cardLabel } from '@/lib/collection';
import { LEAF_ASPECT, pixelLeaf } from '@/lib/pixel-art';
import { useHerbdex } from '@/state/HerbdexProvider';
import { CardFlip } from '../herbdex/CardFlip';
import { CardSparkles } from './CardSparkles';
import { companionAvailable } from '@/lib/plant-sprites';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { PlantSprite } from '../PlantSprite';
import { PixelIsland } from './PixelIsland';
import { RarityMeter } from './RarityMeter';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import type { SpriteStage } from '@/lib/plant-sprites';

/**
 * THE PLANT PROFILE'S HEAD (restore/v1 gate 1).
 *
 * The ORIGINAL live presentation, with the modern logic kept underneath it. Top: the collectible at the V1.2 centred
 * proportions with the small Front / Back / Enlarge controls beneath it (never shrunk to make room for them). Under it, the
 * original plum character panel: the companion on its floating island, rarity and mastery as colour, the three-stage growth
 * strip, ONE next action, then the traditional uses AS PRINTED (three tiles, with the whole printed list one tap away) and the
 * way into the full profile.
 *
 * Nothing here is invented or reworded: every figure is read from the card and from the collection records, trait names come
 * from `traitLabel`, and printed warnings (`children`) sit directly under the identity, above the uses, never behind a control.
 */

function Laurel({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 28" width="12" height="17" fill="currentColor" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M10 27C3 22 1 14 4 3c1 5 3 7 6 8-4 2-5 5-4 8 2-3 4-4 5-4-1 3-1 6-1 12z" />
    </svg>
  );
}

export function SpeciesHero({
  herb,
  stage,
  portraitStage,
  discovered,
  children,
}: {
  /** Printed warnings and corrections: rendered between identity and the traditional uses, never below them. */
  children?: React.ReactNode;
  herb: Herb;
  stage: MasteryStage | null;
  portraitStage: SpriteStage;
  discovered: boolean;
}) {
  const { state } = useHerbdex();
  const discoveredAt = state.discoveries[herb.id];
  const mastered = discovered && stage === 'mastered';
  const reachedIndex = discovered && stage ? MASTERY_STAGES.indexOf(stage) : -1;
  const traits = herb.back.healingTraits;
  const label = discovered && stage ? growCtaLabel(stage) : null;
  const action = !discovered || !stage
    ? null
    : stage === 'discovered'
      ? { href: '#card-mastery', text: label ?? 'Learn this card' }
      : stage === 'learned'
        ? { href: '/scan', text: label ?? 'Find it again' }
        : { href: '/garden', text: 'View companion in the Garden' };

  return (
    <>
      <div className="pd-top">
        <CardSparkles />
        <CardFlip herb={herb} size="hero" />
      </div>

      <section aria-label={`${herb.commonName} overview`} className="character-panel relative mx-4 mt-7 min-w-0 rounded-[1.75rem] p-4 pt-6 sm:mx-auto sm:max-w-xl">
        {/* Pink pixel confetti on the corners: decoration only. */}
        <span aria-hidden="true" className="pixel-confetti pixel-confetti-left" />
        <span aria-hidden="true" className="pixel-confetti pixel-confetti-right" />

        {/* Mastery is the ONE prominent mark, worn on the panel's top edge so it is in the first view. A plant not yet mastered gets a quiet tag. */}
        {mastered ? (
          <p className="mastery-ribbon absolute -top-4 left-1/2 z-30 flex w-max -translate-x-1/2 items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold tracking-[0.1em] uppercase">
            <Laurel />
            {MASTERY_STAGE_LABEL.mastered}
            <Laurel flip />
          </p>
        ) : (
          <p className="absolute -top-4 left-1/2 z-30 flex w-max -translate-x-1/2 items-center gap-1 rounded-full border border-botanical-400/50 bg-plum-900 px-3 py-1 text-xs font-extrabold tracking-[0.1em] text-botanical-200 uppercase">
            <PlantdexIcon name={discovered ? 'check' : 'locked'} className="text-sm" />
            {discovered && stage ? MASTERY_STAGE_LABEL[stage] : 'Undiscovered'}
          </p>
        )}

        <div className="grid grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] items-center gap-1.5">
          <div className="min-w-0">
            <p className="text-[0.72rem] font-bold tracking-[0.1em] text-violet-300 uppercase tabular-nums">{cardLabel(herb)}</p>
            <h1 className="font-display text-gold-plate mt-1 text-[1.55rem] leading-[1.05] font-extrabold min-[360px]:text-3xl">{herb.commonName}</h1>
            <p className="font-botanical mt-0.5 text-base text-violet-200 italic">{herb.scientificName}</p>

            {/* Rarity as colour, then the growth state in words. */}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <RarityMeter rarity={herb.rarity} className="border-0 bg-transparent px-0" />
              {discovered && stage && (
                <>
                  <span className="text-[0.72rem] font-extrabold tracking-[0.08em] text-botanical-200 uppercase">
                    {mastered ? 'Fully grown' : stage === 'learned' ? 'Growing' : 'Sprout'}
                  </span>
                </>
              )}
            </div>

            {discoveredAt && (
              <p className="mt-2 text-[0.8rem] text-violet-200">
                Discovered{' '}
                <time dateTime={discoveredAt}>
                  {new Date(discoveredAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                </time>
              </p>
            )}
          </div>

          <div className="relative" aria-hidden={discovered ? undefined : true}>
            <span aria-hidden="true" className="pointer-events-none absolute -inset-x-3 -top-3 bottom-4 bg-[radial-gradient(closest-side,rgba(255,226,140,0.5),rgba(255,159,207,0.16)_62%,transparent_76%)]" />
            <div className="relative">
              <div className="relative z-10 -mb-[22%] w-[125%] -translate-x-[10%] drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]">
                {companionAvailable(herb.id) ? (
                  <PlantSprite herbId={herb.id} alt={`Pixel-art portrait of ${herb.commonName}`} stage={portraitStage} fit />
                ) : (
                  <CompanionPlaceholder
                    alt="Companion coming soon"
                    caption={discovered && stage ? `${MASTERY_STAGE_LABEL[stage]} - companion coming soon` : 'Companion coming soon'}
                  />
                )}
              </div>
              <PixelIsland className="relative z-0" />
            </div>
          </div>
        </div>

        {/* Mastery badges: the three stages, each a diamond that lights as it is reached. */}
        {discovered && stage && (
          <ol aria-label="Collection progress" className="mt-4 grid grid-cols-3 gap-1.5">
            {MASTERY_STAGES.map((st, i) => {
              const reached = i <= reachedIndex;
              const gold = reached && st === 'mastered';
              return (
                <li
                  key={st}
                  aria-current={st === stage ? 'step' : undefined}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-2 text-[0.78rem] font-bold ${
                    gold
                      ? 'border-gold-500/80 bg-gold-500/20 text-gold-300'
                      : reached
                        ? 'border-pink-accent/60 bg-pink-accent/15 text-violet-50'
                        : 'border-violet-700/70 bg-plum-950/30 text-violet-300'
                  }`}
                >
                  <i aria-hidden="true" className={`block h-2.5 w-2.5 rotate-45 ${gold ? 'bg-gold-400' : reached ? 'bg-pink-accent' : 'bg-violet-700'}`} />
                  <span className="sr-only">{reached ? 'Reached: ' : 'Not yet: '}</span>
                  {MASTERY_STAGE_LABEL[st]}
                </li>
              );
            })}
          </ol>
        )}

        {/* ONE next action, near the identity. */}
        {action && (
          <Link href={action.href} className="rh-btn mt-3 !min-h-12 !text-base" data-testid="pd-next-action">
            {action.text}
            <span aria-hidden="true">&rarr;</span>
          </Link>
        )}

        {/* Printed warnings and corrections: directly under the identity, above the uses, never collapsed. */}
        {children && <div className="mt-4">{children}</div>}

        {/* Medicinal (traditional) uses: the tiles first, the WHOLE printed list one tap away. Framed as tradition once. */}
        {traits.length > 0 && (
          <section data-testid="hero-traditional-uses" aria-labelledby="pd-uses" className="mt-5">
            <h2 id="pd-uses" className="flex items-center gap-1.5 text-[0.72rem] font-extrabold tracking-[0.14em] text-botanical-200 uppercase">
              <PlantdexIcon name="leaves" className="text-sm" />
              Traditional Uses
            </h2>
            <ul className="uses-tiles mt-1.5 grid grid-cols-3 overflow-hidden rounded-2xl">
              {traits.slice(0, 3).map((trait) => (
                <li key={trait} className="flex flex-col items-center gap-1 px-1.5 py-2.5 text-center">
                  <span
                    aria-hidden="true"
                    className="block w-[22px]"
                    style={{ aspectRatio: LEAF_ASPECT, backgroundImage: pixelLeaf(), backgroundSize: '100% 100%', imageRendering: 'pixelated' }}
                  />
                  <span className="text-xs leading-tight font-bold text-botanical-50">{trait}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-center text-[0.8rem] text-pink-accent/90 italic">Traditional use, not proven treatment.</p>

            <details className="mt-2 rounded-2xl border border-violet-600/40 bg-plum-950/30 px-3">
              <summary className="tap-44 flex cursor-pointer items-center justify-between text-sm font-bold text-violet-100">
                All {traits.length} printed Healing Traits
                <span aria-hidden="true" className="text-violet-300">&rsaquo;</span>
              </summary>
              <p className="pb-1 text-[0.8rem] text-violet-200">As printed on the card. Not advice to use any plant.</p>
              <ul className="divide-y divide-violet-700/40 pb-2">
                {traits.map((trait) => {
                  const name = traitLabel(trait);
                  const def = findTerm(name)?.short;
                  return (
                    <li key={trait} className="py-2">
                      <span className="block text-sm font-bold text-violet-50">{name}</span>
                      {def && <span className="block text-[0.8rem] text-violet-200">{def}</span>}
                    </li>
                  );
                })}
              </ul>
            </details>
          </section>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm font-bold">
          {discovered && (
            <>
              <Link href="/garden" className="tap-44 inline-flex items-center text-gold-300 underline underline-offset-4">See in Garden</Link>
              <Link href="/journal" className="tap-44 inline-flex items-center text-gold-300 underline underline-offset-4">Field Journal</Link>
            </>
          )}
          <a href="#safety" className="tap-44 inline-flex items-center text-violet-50 underline underline-offset-4">Safety notes</a>
        </div>

        <a href="#field-identification" className="profile-cta mt-3 flex min-h-14 items-center justify-center gap-2.5 rounded-full px-5 text-[0.95rem] font-extrabold tracking-[0.03em] text-white">
          <PlantdexIcon name="learn" className="text-xl" />
          Explore full plant profile
          <span aria-hidden="true">&rarr;</span>
        </a>
      </section>
    </>
  );
}
