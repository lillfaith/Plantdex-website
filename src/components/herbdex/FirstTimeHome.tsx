'use client';

import { PENDING_CONFIRMATION_NOTE, usePendingConfirmation } from '@/lib/pending-confirmation';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useAuth } from '@/state/AuthProvider';
import { COLLECT_REQUIREMENTS, firstQuestActions } from '@/lib/first-quest-copy';
import { PlantSprite } from '../PlantSprite';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { Insignia } from '../ui/Insignia';
import { getAchievement } from '@/lib/achievements';
import { MASTERY_STAGE_LABEL } from '@/lib/mastery';

/** The species shown as the growth example. Presentation only: a find may be any plant. */
const EXAMPLE = 'taraxacum-officinale';

/**
 * THE FIRST-TIME HOME (restore/v1 gate 1): the original crest, companions and gradients, then ONE dominant action.
 *
 * The crest and the four companions are the page's own header (see `page.tsx`); this is what sits beneath them while the
 * collection is empty and hydrated: a one-line explanation, a single gradient key to the scanner, a small drawn example of
 * how a companion grows, the starter goal (the existing `first-find` achievement) and the requirements in a disclosure.
 * It records nothing and awards nothing; the example is labelled as one.
 */
export function FirstTimeHome({ deck }: { deck?: ReactNode }) {
  const { user, configured } = useAuth();
  const actions = firstQuestActions({ signedIn: !!user, accountsConfigured: configured });
  const pending = usePendingConfirmation() && !user;

  return (
    <section aria-labelledby="first-home-heading" data-first-time-home="true" className="mx-auto mt-6 max-w-md text-left">
      <h2 id="first-home-heading" className="font-display text-center text-2xl leading-tight font-extrabold text-violet-50">
        Find a plant. Collect its card.
      </h2>
      <p className="mt-2 text-center text-base leading-relaxed text-violet-200">
        Each card teaches a plant&apos;s traditional medicinal uses.
      </p>

      <Link href={actions.primary.href} className="rh-btn mt-5">
        <PlantdexIcon name="scan" className="text-xl" />
        {actions.primary.href === '/scan' ? 'Find my first plant' : actions.primary.label}
      </Link>
      {pending && (
        <p data-pending-confirmation className="mt-2 text-center text-sm text-gold-300">
          {PENDING_CONFIRMATION_NOTE}
        </p>
      )}
      {actions.secondary && (
        <p className="mt-1 text-center">
          <Link href={actions.secondary.href} className="tap-44 inline-flex items-center font-bold text-gold-300 underline underline-offset-2">
            {actions.secondary.label}
          </Link>
        </p>
      )}
      {actions.note && <p className="mt-1 text-center text-sm text-violet-300">{actions.note}</p>}

      <div className="rh-card rh-rise mt-6" data-first-home-example="true">
        <p className="rh-tag text-center">Example: how a companion grows</p>
        <div className="rh-grow mt-2">
          {([
            ['sprout', 'discovered'],
            ['growing', 'learned'],
            ['flowering', 'mastered'],
          ] as const).map(([sprite, stage], i) => (
            <div key={stage} className="flex min-w-0 flex-col items-center">
              <div className="w-full max-w-[5.5rem]">
                <PlantSprite herbId={EXAMPLE} stage={sprite} fit alt="" className="w-full" />
              </div>
              <p className="mt-1 text-[0.72rem] font-extrabold tracking-[0.08em] text-gold-300 uppercase">
                {i + 1}. {MASTERY_STAGE_LABEL[stage]}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-sm text-violet-200">
          Find it, learn its card, find it again. Shown with the Dandelion; every plant you find grows the same way.
        </p>
      </div>

      <div className="mt-5 flex items-center gap-3" data-first-home-objective="true">
        <Insignia id="first-find" earned={false} size="lg" />
        <p className="text-sm leading-relaxed text-violet-100">
          <strong className="text-gold-300">Your first goal:</strong> make one find to earn the{' '}
          {getAchievement('first-find')?.name ?? 'First Find'} badge. <span className="text-violet-300">Example reward, not yet earned.</span>
        </p>
      </div>

      <details className="panel mt-4 px-4" data-first-home-details="true">
        <summary className="tap-44 flex cursor-pointer items-center justify-between text-sm font-bold text-violet-100">What counts as a find?</summary>
        <div className="pb-3 text-sm text-violet-100">
          <p>A find counts when you have:</p>
          <ul className="mt-1 list-disc pl-5">
            {COLLECT_REQUIREMENTS.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="mt-2">A photo from your library can identify a plant but never collects it.</p>
        </div>
      </details>

      <p className="mt-4 text-center">
        <Link href="/herbdex" className="tap-44 inline-flex items-center font-bold text-gold-300 underline underline-offset-2">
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
