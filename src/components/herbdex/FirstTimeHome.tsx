'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useAuth } from '@/state/AuthProvider';
import { COLLECT_REQUIREMENTS, firstQuestActions } from '@/lib/first-quest-copy';
import { getPrintedCard } from '@/lib/deck';
import { assetPath } from '@/lib/asset-path';
import { PlantSprite } from '../PlantSprite';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import type { Herb } from '@/lib/types';
import { Insignia } from '../ui/Insignia';
import { getAchievement } from '@/lib/achievements';

/** Companions shown waiting. Presentation only: they are the deck's own sprites, not a promise of what is nearby. */
const WAITING = ['taraxacum-officinale', 'trifolium-pratense', 'achillea-millefolium', 'viola-sororia'] as const;

/** The species shown as the example. Presentation only: a find may be any plant. */
const EXAMPLE = 'taraxacum-officinale';

const DUSK_LAYERS = [
  ['sky', 'ff-dusk__sky'],
  ['hills', 'ff-dusk__hills'],
  ['treeline', 'ff-dusk__treeline'],
  ['meadow', 'ff-dusk__meadow'],
] as const;

/**
 * The approved dusk meadow with a card and its companion standing in it. `example` marks the
 * first-time version, where the card is only an illustration of what a find looks like; the
 * returning Home reuses the same scene with the player's own card and a plain label.
 */
export function DuskScene({ herb, tag, stage, example = false }: { herb: Herb; tag: string; stage: 'sprout' | 'growing' | 'flowering'; example?: boolean }) {
  return (
    <div className="ff-dusk" data-first-home-reward={example ? 'true' : undefined}>
      <span className="ff-dusk__tag">{tag}</span>
      {DUSK_LAYERS.map(([layer, cls]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={layer} className={cls} src={assetPath(`/env/dusk-${layer}.png`)} alt="" aria-hidden="true" />
      ))}
      <div className="ff-dusk__shade" aria-hidden="true" />
      <div className="ff-dusk__stand">
        <Image
          src={assetPath(herb.thumb)}
          alt={example ? `The ${herb.commonName} card, shown as an example` : `The ${herb.commonName} card`}
          width={400}
          height={560}
          className="card-frame ff-dusk__card h-auto overflow-hidden"
        />
        <div className="ff-dusk__plant">
          <PlantSprite herbId={herb.id} stage={stage} fit alt="" className="w-full" />
        </div>
      </div>
    </div>
  );
}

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

  return (
    <section aria-labelledby="first-home-heading" data-first-time-home="true" className="mx-auto max-w-md pt-3 text-left sm:pt-10">
      <div className="ff-rise -mx-4 overflow-hidden sm:mx-0">
        {herb && <DuskScene herb={herb} tag="Example: what you could find" stage="flowering" example />}

        <div className="ff-ground--stage px-4 pt-4 pb-4">
          <h1 id="first-home-heading" className="ff-title text-center">
            Find a plant. Collect its card.
          </h1>
          <p className="ff-body mt-2 flex items-start gap-2 text-violet-100">
            <PlantdexIcon name="learn" className="mt-0.5 shrink-0 text-xl text-violet-300" />
            <span>Each card teaches a plant&apos;s traditional medicinal uses.</span>
          </p>

          <Link href={actions.primary.href} className="ff-btn ff-btn--primary ff-btn--block mt-5">
            <PlantdexIcon name="scan" className="text-xl" />
            {actions.primary.href === '/scan' ? 'Scan a plant' : actions.primary.label}
          </Link>
          {actions.secondary && (
            <p className="mt-1 text-center">
              <Link href={actions.secondary.href} className="ff-btn ff-btn--tertiary">
                {actions.secondary.label}
              </Link>
            </p>
          )}
          {actions.note && <p className="ff-meta mt-1 text-center">{actions.note}</p>}

        <div className="mt-5 flex items-center gap-3" data-first-home-objective="true">
          <Insignia id="first-find" earned={false} size="lg" />
          <p className="ff-body">
            <strong className="text-gold-300">Your first goal:</strong> make one find to earn the{' '}
            {getAchievement('first-find')?.name ?? 'First Find'} badge. <span className="ff-meta">Example reward, not yet earned.</span>
          </p>
        </div>

        <ul aria-label="Companions waiting in the deck" className="mt-4 flex items-end justify-between gap-2" data-first-home-companions="true">
          {WAITING.map((id) => {
            const h = getPrintedCard(id);
            return h ? (
              <li key={id} className="min-w-0 flex-1 text-center">
                <PlantSprite herbId={id} fit alt="" className="w-full" />
                <span className="ff-meta block truncate">{h.commonName}</span>
              </li>
            ) : null;
          })}
        </ul>
        <p className="ff-meta mt-1 text-center">Companions from the deck, waiting for their first find.</p>

        <details className="d2-disc mt-4" data-first-home-details="true">
          <summary className="d2-label flex min-h-11 cursor-pointer items-center justify-between text-violet-100">What counts as a find?</summary>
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
