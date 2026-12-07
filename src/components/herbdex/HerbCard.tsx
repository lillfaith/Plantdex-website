'use client';

import Image from 'next/image';
import Link from 'next/link';
import { CardFoil } from '../game/CardFoil';
import type { Herb } from '@/lib/types';
import { assetPath } from '@/lib/asset-path';
import { MASTERY_STAGE_LABEL, type MasteryStage } from '@/lib/mastery';
import { RarityBadge } from './RarityBadge';

/**
 * A single slot in the Herbdex grid.
 *
 * Discovered: the real card face, with a corner marker for its mastery stage.
 * Undiscovered: the same art rendered as a silhouette, with the literal words
 * "Not discovered" — the state is never conveyed by the visual treatment alone
 * (AGENTS.md: essential information must not depend solely on colour). The stage marker
 * follows the same rule: every marker carries its stage name in the accessible label.
 */
/**
 * A Field Card's XP state, and ONLY ever passed for a Field Card.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHY THE TILE NEEDED A THIRD STATE AT ALL.
 *
 * `discovered` is binary and that was correct while the grid held only printed cards,
 * where the single question is "have you found this plant". A Field Card asks two
 * questions at once — have you EARNED it (XP), and have you FOUND it (outdoors) — and
 * they have different answers.
 *
 * Reusing the undiscovered branch would have re-created, in the grid, precisely the bug
 * CLAUDE.md records fixing on the card page: a player who had WON a Field Card was shown
 * a silhouette captioned "Not discovered" and told to go outside and find it. Earning and
 * finding stay three separate facts here — locked, earned, found — exactly as they are in
 * the reducer.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export type FieldCardUnlock =
  /** Below the threshold. The tile names the XP, because that is what actually opens it. */
  | { kind: 'locked'; xp: number }
  /** Past the threshold. The card is readable and owned — but still not FOUND. */
  | { kind: 'earned' };

function stageClassFor(showFace: boolean, discovered: boolean, stage: MasteryStage | null): string {
  if (!showFace) return 'stage-undiscovered';
  if (!discovered) return 'stage-discovered';
  return stage === 'mastered' ? 'stage-mastered' : stage === 'learned' ? 'stage-learned' : 'stage-discovered';
}

export function HerbCard({
  herb,
  discovered,
  stage = null,
  priority = false,
  unlock,
}: {
  herb: Herb;
  discovered: boolean;
  /** Mastery stage, or null while storage is still loading. */
  stage?: MasteryStage | null;
  priority?: boolean;
  /** Field Cards only. Absent for every printed card, whose behaviour is unchanged. */
  unlock?: FieldCardUnlock;
}) {
  const number = `#${String(herb.cardNumber).padStart(2, '0')}`;
  const stageLabel = stage ? MASTERY_STAGE_LABEL[stage] : 'Discovered';

  /*
   * An earned Field Card shows its face. It is owned and readable — withholding the
   * artwork from somebody who crossed the threshold would make the reward invisible at
   * the one place they go to look at their collection. What it does NOT get is the stage
   * marker or the rarity badge: those belong to a card that was found.
   */
  const earned = unlock?.kind === 'earned';
  const showFace = discovered || earned;
  const locked = unlock?.kind === 'locked' ? unlock : null;

  const stageIndex = stage === 'mastered' ? 3 : stage === 'learned' ? 2 : 1;
  const treatment = stageClassFor(showFace, discovered, stage);
  const label = locked
    ? `Card ${number}. Field Card, locked. ${locked.xp.toLocaleString()} XP to unlock.`
    : earned
      ? `${herb.commonName}, card ${number}, ${herb.rarity}. Field Card, earned with XP. Not yet found.`
      : discovered
        ? `${herb.commonName}, card ${number}, ${herb.rarity}. ${stageLabel}.`
        : `Card ${number}. Not discovered.`;
  const plainNumber = String(herb.cardNumber).padStart(2, '0');

  return (
    /*
      D2.3.1 TILE. The approved collection draws the card art ALONE inside its stage treatment
      (nothing under it but plain text), so the stage ring, the gold tabs and the dark numbered
      back belong to `.d2-tile`, and the caption sits below on the page ground with no panel.
      The stage is still a word AND a row of pips, never a colour alone. No aura: rarity is
      printed on the card art and in the caption line.
    */
    <div className="d2-card" data-stage-treatment={treatment}>
      <Link href={`/herbdex/${herb.id}`} aria-label={label} className="group block" data-glow={showFace ? (stage === 'mastered' ? 'gold' : stage === 'learned' ? 'pink' : 'violet') : undefined}>
        <div className={`d2-tile relative ${treatment}`}>
          <div
            className={`relative aspect-[356/576] overflow-hidden ${showFace ? 'bg-plum-800' : ''}`}
          >
            {showFace ? (
              <Image
                src={assetPath(herb.thumb)}
                alt={`Plantdex card ${number}: ${herb.commonName} (${herb.scientificName})`}
                fill
                sizes="(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 640px) 30vw, 45vw"
                priority={priority}
                loading={priority ? undefined : 'lazy'}
                className="object-cover"
              />
            ) : (
              <UndiscoveredBack numeral={plainNumber} />
            )}
            {showFace && <CardFoil rarity={herb.rarity} />}
          </div>
        </div>

        <div className="d2-card__cap">
          {showFace ? (
            <p className="d2-card__name">
              <span className="d2-card__num">{plainNumber}</span> {herb.commonName}
            </p>
          ) : (
            <p className="d2-card__name d2-card__name--quiet">No. {plainNumber}</p>
          )}
          {discovered ? (
            <p className="d2-card__stage" data-stage={stage ?? 'discovered'}>
              <span aria-hidden="true" className="d2-pips">
                {[1, 2, 3].map((i) => (
                  <i key={i} data-on={i <= stageIndex ? 'true' : 'false'} />
                ))}
              </span>
              {stageLabel}
            </p>
          ) : earned ? (
            /* Earned, not found — and it says so, because those are different records. */
            <p className="d2-card__stage">Earned &middot; not yet found</p>
          ) : (
            <p className="d2-card__stage">
              {locked ? `Earned with XP \u00b7 ${locked.xp.toLocaleString()} XP` : 'Undiscovered'}
            </p>
          )}
          {discovered && <RarityBadge rarity={herb.rarity} tone="quiet" />}
        </div>
      </Link>
    </div>
  );
}

/** A card lying face down: dark, patterned and numbered. No silhouette, no name, nothing to peek at. */
function UndiscoveredBack({ numeral }: { numeral: string }) {
  return (
    <div aria-hidden="true" className="d2-undisc">
      <span className="d2-undisc__num">{numeral}</span>
      <svg viewBox="0 0 16 16" className="d2-undisc__emblem" shapeRendering="crispEdges" fill="currentColor">
        <path d="M5 1h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2zM5 3v1H4v1H3v4h1v1h1v1h6v-1h1V9h1V5h-1V4h-1V3zM7 5h2v2h2v2H9v2H7V9H5V7h2z" />
      </svg>
    </div>
  );
}
