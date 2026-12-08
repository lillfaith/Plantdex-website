'use client';

import type { Herb } from '@/lib/types';
import type { MasteryStage } from '@/lib/mastery';
import { MASTERY_STAGE_LABEL, MASTERY_STAGES } from '@/lib/mastery';
import { traitLabel } from '@/lib/trait-labels';
import { findTerm } from '@/lib/glossary';
import Link from 'next/link';
import { cardLabel } from '@/lib/collection';
import { useHerbdex } from '@/state/HerbdexProvider';
import { CardFlip } from '../herbdex/CardFlip';
import { companionAvailable } from '@/lib/plant-sprites';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { PlantSprite } from '../PlantSprite';
import { RARITY_LABEL } from '@/lib/deck';
import type { SpriteStage } from '@/lib/plant-sprites';

/**
 * THE PLANT PROFILE'S HEAD (D2.3.1, restoring approved 60a-63b).
 *
 * Two bands, one component. A short dark exhibition holds the compact printed card with an aligned Front/Back control and a way to
 * enlarge it at full resolution; everything below it is the ivory field guide, which opens with the plant's IDENTITY (names, encounter
 * rate, season, progression) and then, straight after, the traditional uses AS PRINTED. Medicinal uses are not in a tab and not
 * buried: they are the first section of the reading half, framed as tradition and never as advice.
 *
 * Nothing here is invented or reworded: every figure is read from the card and from the collection records, the trait names come
 * from `traitLabel` (full names, not the card's abbreviations) and the whole printed list is shown, not the first few.
 */

const SEASON_WORD = (herb: Herb) => String(herb.season);

export function SpeciesHero({
  herb,
  stage,
  portraitStage,
  discovered,
  children,
}: {
  /** Printed warnings and corrections: rendered between progression and the traditional uses, never below them. */
  children?: React.ReactNode;
  herb: Herb;
  stage: MasteryStage | null;
  portraitStage: SpriteStage;
  discovered: boolean;
}) {
  const { state } = useHerbdex();
  const discoveredAt = state.discoveries[herb.id];
  const reachedIndex = discovered && stage ? MASTERY_STAGES.indexOf(stage) : -1;
  const traits = herb.back.healingTraits;

  return (
    <>
      <div className="pd-top">
        <CardFlip herb={herb} size="hero" />
      </div>

      <section aria-label={`${herb.commonName} overview`} className="pd-ident">
        <div className="pd-ident__row">
          <div className="min-w-0">
            <p className="pd-eyebrow">{cardLabel(herb)}</p>
            <h1 className="pd-h1 break-words">{herb.commonName}</h1>
            <p className="pd-sci">{herb.scientificName}</p>
          </div>
          <div className="pd-companion" aria-hidden={discovered ? undefined : true}>
            {companionAvailable(herb.id) ? (
              <PlantSprite herbId={herb.id} alt={`Pixel-art portrait of ${herb.commonName}`} stage={portraitStage} fit />
            ) : (
              <CompanionPlaceholder
                alt="Companion coming soon"
                caption={
                  discovered && stage
                    ? `${MASTERY_STAGE_LABEL[stage]} - companion coming soon`
                    : 'Companion coming soon'
                }
              />
            )}
          </div>
        </div>

        <p className="pd-meta">
          <span>Encounter rate: {RARITY_LABEL[herb.rarity]}</span>
          <span>{SEASON_WORD(herb)}</span>
          <a href="#safety" className="pd-safety-link">
            Safety notes
          </a>
        </p>

        {discovered && stage && (
          <ol aria-label="Collection progress" className="pd-stages">
            {MASTERY_STAGES.map((st, i) => {
              const reached = i <= reachedIndex;
              return (
                <li key={st} aria-current={st === stage ? 'step' : undefined} data-reached={reached || undefined}>
                  <span className="pd-dia" aria-hidden="true" />
                  <span className="sr-only">{reached ? 'Reached: ' : 'Not yet: '}</span>
                  {MASTERY_STAGE_LABEL[st]}
                </li>
              );
            })}
          </ol>
        )}

        <div className="pd-actions">
          {discovered && (
            <>
              <Link href="/garden" className="pd-link">
                See in Garden
              </Link>
              <Link href="/journal" className="pd-link">
                Field Journal
              </Link>
            </>
          )}
          {discoveredAt && (
            <span className="pd-date">
              Discovered{' '}
              <time dateTime={discoveredAt}>
                {new Date(discoveredAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
              </time>
            </span>
          )}
        </div>

        {children}

        {/* Medicinal (traditional) uses straight after identity: the WHOLE printed list, full names, framed as tradition ONCE here. */}
        {traits.length > 0 && (
          <section data-testid="hero-traditional-uses" aria-labelledby="pd-uses" className="pd-uses">
            <h2 id="pd-uses" className="pd-h2">
              Medicinal uses
            </h2>
            <p className="pd-note">
              Healing Traits, as printed on the card. Not advice to use any plant. Traditional use, not proven treatment.
            </p>
            <ul className="pd-traits">
              {traits.map((trait) => {
                const name = traitLabel(trait);
                const def = findTerm(name)?.short;
                return (
                  <li key={trait}>
                    <span className="pd-trait-name">{name}</span>
                    {def && <span className="pd-trait-def">{def}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </section>
    </>
  );
}
