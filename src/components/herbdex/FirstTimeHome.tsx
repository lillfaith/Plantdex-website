'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useAuth } from '@/state/AuthProvider';
import { COLLECT_REQUIREMENTS, firstQuestActions } from '@/lib/first-quest-copy';
import { getAchievement } from '@/lib/achievements';
import { FIELD_FRAMES } from '@/lib/field-frames';
import { getPrintedCard } from '@/lib/deck';
import { assetPath } from '@/lib/asset-path';
import { PlantSprite } from '../PlantSprite';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { ProfileAvatar } from '../profile/ProfileAvatar';

/** The species shown as the example. Presentation only: a find may be any plant. */
const EXAMPLE = 'taraxacum-officinale';

/**
 * THE FIRST-TIME HOME: one welcome, one action.
 *
 * Shown instead of the long hero while the collection is empty and hydrated. A plant character
 * introduces the idea, the reward is drawn rather than described (the real Dandelion card art
 * as an EXAMPLE, the First Find badge, the Amber Ring), one gold key leads to the scanner, and
 * the requirements sit in a disclosure beside it. The physical deck is passed in as `deck` and
 * rendered quietly below. It records nothing and awards nothing.
 */
export function FirstTimeHome({ deck }: { deck?: ReactNode }) {
  const { user, configured } = useAuth();
  const actions = firstQuestActions({ signedIn: !!user, accountsConfigured: configured });
  const herb = getPrintedCard(EXAMPLE);
  const badge = getAchievement('first-find');
  const amberRing = FIELD_FRAMES.find((f) => f.id === 'amber-ring');

  return (
    <section aria-labelledby="first-home-heading" data-first-time-home="true" className="mx-auto max-w-md pt-10 text-left sm:pt-14">
      <div className="ff-ground--stage ff-rise overflow-hidden px-4 pt-5 pb-4">
        <p className="ff-eyebrow">Welcome to Plantdex</p>
        <h1 id="first-home-heading" className="ff-title mt-1">
          Find your first plant
        </h1>
        <p className="ff-body mt-2 text-violet-100">
          Photograph a plant growing near you. If it matches a card, the card is yours and the plant
          starts growing in your Garden.
        </p>

        {herb && (
          <div className="mt-4 flex items-end gap-3" data-first-home-reward="true">
            <div className="ff-plinth w-[50%] shrink-0">
              <PlantSprite herbId={herb.id} stage="flowering" fit alt="" className="w-full" />
            </div>
            <figure className="m-0 min-w-0 flex-1 pb-1">
              <Image
                src={assetPath(herb.thumb)}
                alt={`The ${herb.commonName} card, shown as an example`}
                width={400}
                height={560}
                className="card-frame mx-auto block h-auto w-[84%] overflow-hidden rounded-xl shadow-card"
              />
              <figcaption className="ff-meta mt-2 text-center">Example: the {herb.commonName} card</figcaption>
            </figure>
          </div>
        )}

        {badge && amberRing && (
          <ul className="mt-4 flex items-center gap-4" aria-label="Your first find also earns">
            <li className="ff-label flex items-center gap-2 text-gold-300">
              <PlantdexIcon name="sprout" className="text-2xl text-gold-400" />
              {badge.name} badge
            </li>
            <li className="ff-label flex items-center gap-2 text-gold-300">
              <ProfileAvatar herbId={EXAMPLE} frame={amberRing} size="xs" />
              {amberRing.name} frame
            </li>
          </ul>
        )}

        <Link href={actions.primary.href} className="ff-btn ff-btn--primary ff-btn--block mt-5">
          {actions.primary.label}
        </Link>
        {actions.secondary && (
          <p className="mt-1 text-center">
            <Link href={actions.secondary.href} className="ff-btn ff-btn--tertiary">
              {actions.secondary.label}
            </Link>
          </p>
        )}
        {actions.note && <p className="ff-meta mt-1 text-center">{actions.note}</p>}

        <details className="ff-paper mt-3 px-3 py-1" data-first-home-details="true">
          <summary className="ff-label flex min-h-11 cursor-pointer items-center">What counts as a find?</summary>
          <div className="pb-3">
            <p className="ff-body">A find counts when you have:</p>
            <ul className="ff-body mt-1 list-disc pl-5">
              {COLLECT_REQUIREMENTS.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="ff-body mt-2">A photo from your library can identify a plant but never collects it.</p>
          </div>
        </details>
      </div>

      <p className="mt-4 text-center">
        <Link href="/herbdex" className="ff-btn ff-btn--tertiary">
          Browse the cards
        </Link>
      </p>
      {deck && <div className="mt-6">{deck}</div>}
    </section>
  );
}

/**
 * Swaps the first-time view in for an empty, hydrated collection. Until the store is ready the
 * ordinary hero is in the HTML (so the page is never empty to a crawler) but held invisible, so a
 * new player never sees the returning layout flash before theirs.
 */
export function HomeFirstTimeGate({
  first,
  returning,
  children,
}: {
  first: ReactNode;
  returning?: ReactNode;
  children: ReactNode;
}) {
  const { ready, discoveredCount } = useHerbdex();
  if (ready && discoveredCount === 0) return <div className="ff-gate" data-ready="true">{first}</div>;
  if (ready && returning) return <div className="ff-gate" data-ready="true">{returning}</div>;
  return (
    <div className="ff-gate" data-ready={ready ? 'true' : 'false'}>
      {children}
    </div>
  );
}
