'use client';

import type { EarnedMoment } from '@/lib/earned-moments';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { CountUp } from '@/components/herbdex/CountUp';
import '@/components/scan/restore-lane2.css';
import Link from 'next/link';
import Image from 'next/image';
import { PlantSprite } from '@/components/PlantSprite';
import { assetPath } from '@/lib/asset-path';
import { FIELD_CARD_SLOTS, FIELD_CARDS_NAME } from '@/lib/field-cards';
import { cardTopHref } from '@/lib/planting';
import { PixelIsland } from '@/components/game/PixelIsland';
import { gardenPlantHref } from '@/lib/card-reveal-beats';
import { getCollectibleCard } from '@/lib/deck';
import { haptic } from '@/lib/haptics';
import { MASTERY_STAGE_BLURB, MASTERY_STAGE_LABEL, tracksMastery } from '@/lib/mastery';
import { hasSprite } from '@/lib/plant-sprites';
import { LEVELS, XP_FOR_MASTERY } from '@/lib/progression';

/**
 * THE EARNED-MOMENT CARD. One at a time, non-blocking, and only ever for a real event.
 *
 * This mirrors the contract of `src/lib/earned-moments.ts` (coordinator lane, branch
 * `coord/earned-moments-core`). It is declared locally so this lane builds on its own; the
 * type now comes from that module.
 * The shapes must stay identical.
 */
export type { EarnedMoment };

/** The motion lasts about this long; Skip lands the end state before it. */
export const EARNED_MOTION_MS = 1150;
/** Auto-dismiss, only if the player has not touched the card. Level-up is the bigger beat. */
export const EARNED_HOLD_MS = 5000;
export const EARNED_LEVEL_HOLD_MS = 6500;

export interface MomentCopy {
  kicker: string;
  title: string;
  detail: string | null;
  /** Short one-line label used when this moment is folded into a "+N more" line. */
  short: string;
}

/**
 * Every word comes from the lib the real screens read: level names from `LEVELS`, the stage
 * label and blurb from `mastery.ts`, and the card name from the deck. Nothing here states an XP number (the moment never claims a payout) and
 * nothing implies a medicinal effect.
 */
const fieldCardSlot = (ordinal: number) => FIELD_CARD_SLOTS.find((slot) => slot.ordinal === ordinal);
const fieldCardName = (ordinal: number): string => fieldCardSlot(ordinal)?.card?.commonName ?? `Field Card ${ordinal}`;

export function describeMoment(moment: EarnedMoment): MomentCopy {
  if (moment.kind === 'level-up') {
    const name = LEVELS.find((level) => level.level === moment.toLevel)?.name ?? null;
    return { kicker: 'Level up', title: `Level ${moment.toLevel}`, detail: name, short: `Level ${moment.toLevel}` };
  }
  if (moment.kind === 'field-card') {
    const name = fieldCardName(moment.ordinal);
    return { kicker: `${FIELD_CARDS_NAME} unlocked`, title: name, detail: 'Earned with XP, not found outdoors.', short: `${name} unlocked` };
  }
  const name = getCollectibleCard(moment.herbId)?.commonName ?? 'A card';
  return {
    kicker: MASTERY_STAGE_LABEL.mastered,
    title: name,
    detail: MASTERY_STAGE_BLURB.mastered,
    short: `${name} ${MASTERY_STAGE_LABEL.mastered.toLowerCase()}`,
  };
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Eight pixel dots thrown outward on a fixed grid. Positions are data, not randomness. */
const BURST: readonly (readonly [number, number])[] = [
  [-26, 0],
  [26, 0],
  [0, -26],
  [0, 26],
  [-18, -18],
  [18, -18],
  [-18, 18],
  [18, 18],
];

function Burst() {
  return (
    <span aria-hidden="true" className="earned-burst">
      {BURST.map(([x, y], index) => (
        <i
          key={index}
          className={index % 2 === 0 ? 'earned-dot' : 'earned-dot earned-dot-alt'}
          style={{ '--bx': `${x}px`, '--by': `${y}px` } as CSSProperties}
        />
      ))}
    </span>
  );
}

/**
 * Is a modal `<dialog>` open anywhere? A modal sits in the top layer, so a card shown under it
 * is invisible while its clock runs. The host therefore does not mount the card (no motion, no
 * auto-dismiss, no Escape handler, no acknowledgement) until the last one closes. Event driven:
 * one MutationObserver on the `open` attribute and on dialogs entering or leaving the tree,
 * plus a capturing `close` listener. No polling.
 */
function subscribeDialogs(notify: () => void): () => void {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['open'],
  });
  document.addEventListener('close', notify, true);
  return () => {
    observer.disconnect();
    document.removeEventListener('close', notify, true);
  };
}
const dialogOpen = () => document.querySelector('dialog[open]') !== null;

const MAX_ROWS = 3;

export interface Adventure { href: string; label: string; note: string }

function Row({ moment, labelled, settled, onDismiss, adventure }: { moment: EarnedMoment; labelled: boolean; settled: boolean; onDismiss: () => void; adventure?: Adventure }) {
  const copy = describeMoment(moment);
  if (moment.kind === 'field-card') {
    /* A FIELD CARD IS ANNOUNCED ON ITS OWN, AFTER THE DISCOVERY SCREEN THAT EARNED THE XP: the card art, its name, and ONE way to open it. A slot with no card is named by ordinal and offers no link. */
    const card = fieldCardSlot(moment.ordinal)?.card;
    return (
      <li className="earned-row" data-earned-kind="field-card" data-earned-final="true">
        <span aria-hidden="true" className="earned-ribbon">{copy.kicker}</span>
        {card && (
          <div className="earned-final-art">
            <span aria-hidden="true" className="earned-final-glow" />
            {!settled && <Burst />}
            <span className="card-frame block w-28 overflow-hidden rounded-lg shadow-card-lift">
              <Image src={assetPath(card.thumb)} alt="" width={400} height={648} className="h-full w-full object-cover" />
            </span>
          </div>
        )}
        <p className="earned-title">{copy.title}</p>
        <p className="earned-detail">{copy.detail}</p>
        {card && (
          <Link href={cardTopHref(card.id)} onClick={onDismiss} className="earned-cta">
            View your Field Card
          </Link>
        )}
      </li>
    );
  }
  const showSprite = moment.kind === 'mastery' && hasSprite(moment.herbId);
  if (moment.kind === 'mastery' && showSprite) {
    /* THE FINAL FORM: the flowering companion, large, on its island under a gold ribbon, with the real XP and ONE next step. */
    return (
      <li className="earned-row" data-earned-kind="mastery" data-earned-final="true">
        <span aria-hidden="true" className="earned-ribbon">{copy.kicker}</span>
        <div className="earned-final-art">
          <span aria-hidden="true" className="earned-final-glow" />
          {!settled && <Burst />}
          <div className="earned-final-sprite">
            <PlantSprite herbId={moment.herbId} alt={copy.title} stage="flowering" fit once={!settled} frozen={settled} />
          </div>
          <PixelIsland className="relative z-0" />
        </div>
        <p className="earned-title">{copy.title}</p>
        <p className="earned-detail">
          {copy.detail}
          {tracksMastery(moment.herbId) && <span className="earned-xp"> +{XP_FOR_MASTERY} XP</span>}
        </p>
        {adventure && <p className="earned-note">{adventure.note}</p>}
        <Link href={adventure?.href ?? gardenPlantHref(moment.herbId)} onClick={onDismiss} className="earned-cta">
          {adventure?.label ?? 'See it in the Garden'}
        </Link>
        {adventure && (
          <Link href={gardenPlantHref(moment.herbId)} onClick={onDismiss} className="earned-sub">
            See it in the Garden
          </Link>
        )}
      </li>
    );
  }
  return (
    <li className="earned-row" data-earned-kind={moment.kind}>
      <div className="earned-art" aria-hidden={showSprite ? undefined : true}>
        {!settled && <Burst />}
        {showSprite && moment.kind === 'mastery' ? (
          <PlantSprite
            herbId={moment.herbId}
            alt={getCollectibleCard(moment.herbId)?.commonName ?? ''}
            stage="flowering"
            fit
            frozen={settled}
            className="earned-sprite"
          />
        ) : (
          <span className="earned-glyph" aria-hidden="true">
            {moment.kind === 'level-up' ? moment.toLevel : <i className="earned-tick" />}
          </span>
        )}
        {moment.kind === 'level-up' && <i aria-hidden="true" className="earned-star" />}
      </div>
      <div className="earned-text">
        {labelled && <p className="earned-label">{copy.kicker}</p>}
        <p className="earned-title">
          {moment.kind === 'level-up' && !settled ? (
            <CountUp from={moment.fromLevel} to={moment.toLevel} durationMs={700} prefix="Level " />
          ) : (
            copy.title
          )}
        </p>
        {copy.detail && <p className="earned-detail">{copy.detail}</p>}
      </div>
    </li>
  );
}

/** The header names the kind when every row is one kind, and just says "Earned" otherwise. */
export function headerKicker(moments: readonly EarnedMoment[]): string {
  const kinds = new Set(moments.map((m) => m.kind));
  const first = moments[0];
  return first && kinds.size === 1 ? describeMoment(first).kicker : 'Earned';
}

function MomentCard({
  moments,
  hidden,
  onDismiss,
  adventure,
}: {
  moments: EarnedMoment[];
  hidden: number;
  onDismiss: () => void;
  adventure?: Adventure;
}) {
  // Reduced motion starts at the end state. Safe on the server: the host renders nothing
  // there because the pending list is empty until the provider is ready.
  const [settled, setSettled] = useState(prefersReducedMotion);
  const touched = useRef(false);
  // A Field Card is the bigger beat and carries a link, so it gets the longer hold, like a level-up.
  const isLevel = moments.some((m) => m.kind === 'level-up' || m.kind === 'field-card');

  // The one haptic, on the real event. A no-op on iOS web and under reduced motion.
  const firstKind = moments[0]?.kind;
  useEffect(() => {
    haptic('success');
  }, [firstKind]);

  // Motion ends by itself; Skip just gets there sooner.
  useEffect(() => {
    if (settled) return;
    const timer = window.setTimeout(() => setSettled(true), EARNED_MOTION_MS);
    return () => window.clearTimeout(timer);
  }, [settled]);

  // Auto-dismiss only if the player never interacted. Touching the card keeps it.
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (!touched.current) onDismiss();
      },
      isLevel ? EARNED_LEVEL_HOLD_MS : EARNED_HOLD_MS,
    );
    return () => window.clearTimeout(timer);
  }, [isLevel, onDismiss]);

  // First Escape or Skip lands the end state; the next one closes.
  const skip = () => {
    touched.current = true;
    if (!settled) setSettled(true);
    else onDismiss();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      touched.current = true;
      if (!settled) setSettled(true);
      else onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settled, onDismiss]);

  const labelled = new Set(moments.map((m) => m.kind)).size > 1;

  return (
    <div
      role="status"
      aria-live="polite"
      data-settled={settled ? 'true' : 'false'}
      data-earned-rows={moments.length}
      onPointerDown={() => {
        touched.current = true;
      }}
      className={`earned-card ${settled ? 'earned-settled' : ''} ${moments.some((m) => (m.kind === 'mastery' && hasSprite(m.herbId)) || m.kind === 'field-card') ? 'earned-card--final' : ''}`}
    >
      <div className="earned-head">
        <p className="earned-kicker">{headerKicker(moments)}</p>
        <button type="button" onClick={skip} className="earned-skip min-h-11 min-w-11">
          {settled ? 'Done' : 'Skip'}
          <span className="sr-only"> this notice</span>
        </button>
      </div>
      <ul className="earned-rows">
        {moments.map((moment) => (
          <Row key={moment.id} moment={moment} labelled={labelled} settled={settled} adventure={adventure} onDismiss={() => { touched.current = true; onDismiss(); }} />
        ))}
      </ul>
      {hidden > 0 && <p className="earned-more">+{hidden} more</p>}
    </div>
  );
}

/**
 * ONE card for everything pending: up to three rows (level-up, mastery), then a
 * "+N more" line. A single Skip or Done acknowledges exactly the rows shown; the rest stay
 * queued and appear in the next card, so nothing is acknowledged unseen.
 *
 * It is anchored above the bottom nav and does not take focus, cover a primary action or
 * block the page: `role="status"`, no scrim, no trap. Pure display of data it is handed.
 * While a modal dialog is open it is not mounted at all (see `subscribeDialogs`).
 */
export function EarnedMomentHost({
  moments,
  onAcknowledge,
  adventure,
}: {
  moments: EarnedMoment[];
  onAcknowledge: (id: string) => void;
  /** Where mastery points next, from the committed collection. Optional: without it the one action is the Garden. */
  adventure?: Adventure;
}) {
  const first = moments[0];
  const blocked = useSyncExternalStore(subscribeDialogs, dialogOpen, () => false);
  // Latest list for the dismiss handler without re-arming the card's timers on each change.
  const latest = useRef(moments);
  useEffect(() => {
    latest.current = moments;
  });
  const acknowledgeShown = useRef((): void => undefined);
  useEffect(() => {
    acknowledgeShown.current = () => {
      for (const moment of latest.current.slice(0, MAX_ROWS)) onAcknowledge(moment.id);
    };
  }, [onAcknowledge]);
  const [dismiss] = useState(() => () => acknowledgeShown.current());

  // Moments stay queued in the provider; they simply wait for the dialog to close.
  if (!first || blocked) return null;

  const shown = moments.slice(0, MAX_ROWS);
  return (
    <div className="earned-host">
      <MomentCard key={first.id} moments={shown} hidden={moments.length - shown.length} onDismiss={dismiss} adventure={adventure} />
    </div>
  );
}
