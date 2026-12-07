'use client';

import { useEffect, useState } from 'react';

import Link from 'next/link';
import { PRINTED_DECK_SIZE, getPrintedCard, printedCardsInDeckOrder } from '@/lib/deck';
import { useHerbdex } from '@/state/HerbdexProvider';
import { buildGarden, nextStageHint, MASTERY_BY_GARDEN_STAGE } from '@/lib/garden';
import { MASTERY_STAGE_LABEL } from '@/lib/mastery';
import { clearAdvanced, recordStages, useGardenMoments } from '@/lib/garden-moments';
import { GrowthSprite } from './GrowthSprite';
import { useAuth } from '@/state/AuthProvider';
import { useBossForms } from '@/lib/boss-forms';
import { Art } from '@/components/challenges/ChallengeArt';
import { GrowthPlaceholder } from '../GrowthLoader';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { FirstUseHint } from '../ui/FirstUseHint';
import { assetPath } from '@/lib/asset-path';
import { plantIdFromHash } from '@/lib/card-reveal-beats';

/**
 * My Garden — every species the player has discovered, growing as they engage with it.
 *
 * Each plant is its own CREATURE at the stage that player has grown it to: a shy green
 * rosette while it is only discovered, a bud once its card is learned, the full character
 * once it is mastered. The card page draws the same creature from the same lookup, so a
 * player's dandelion is the same age in both places. Stages are authored one species at a
 * time (see `docs/creature-stages.md`); a species without them yet shows its adult, which
 * is what every portrait on the site did before staging existed.
 *
 * The stage is also written under every sprite, because AGENTS.md does not allow the
 * artwork to be the only thing carrying it.
 */
export function GardenView() {
  const { state, ready, masteredCount } = useHerbdex();

  const order = printedCardsInDeckOrder().map((herb) => herb.id);
  const garden = ready ? buildGarden(state, order) : [];

  /*
   * WHICH PLANTS GREW SINCE THIS SESSION LAST SHOWED THEM — see `garden-moments.ts` for why
   * that question, and not "did this render", is the one worth asking.
   *
   * Recorded in an effect because it writes to a module-level store: doing it during render
   * makes the component impure and fires twice under StrictMode. The cleanup clears the batch
   * after 1.2s, the same beat `MasteryTrack` uses to retire its own earned flag, so the
   * announcement ends by itself rather than sitting on the page until you navigate away.
   */
  const [picked, setPicked] = useState<string | null>(null);
  const justAdvanced = useGardenMoments();
  // Optional fourth form, shown in the Garden only. Off unless the build flag is set; never
  // changes the mastery word, the growth stage or anything the progression reads.
  const { user } = useAuth();
  const bossForms = useBossForms(
    user?.id,
    garden.filter((entry) => entry.stage === 'flowering').map((entry) => entry.herbId),
  );
  /*
   * DEEP LINK: `/garden#plant-<id>` opens THAT plant's tile ("See Dandelion grow"). The hash is
   * read once the garden has data, scrolled to and ringed (static, no loop), and only for a plant
   * the player actually has — an id that is not planted (or not a card) is ignored, so the link
   * cannot reveal or imply a plant that is not theirs. It reads no store beyond what is already here.
   */
  const plantedKey = garden.map((entry) => entry.herbId).join(',');
  useEffect(() => {
    if (!ready) return;
    const id = plantIdFromHash(window.location.hash);
    if (!id || !plantedKey.split(',').includes(id)) return;
    const tile = document.getElementById(`plant-${id}`);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tile?.classList.add('garden-spotlight');
    tile?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    queueMicrotask(() => setPicked(id));
    tile?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }, [ready, plantedKey]);
  // Contextual selection: tapping a bed selects its plant; the action panel below answers for it.
  const selectedId =
    garden.find((entry) => entry.herbId === picked)?.herbId ?? garden[0]?.herbId ?? null;
  const selectedEntry = garden.find((entry) => entry.herbId === selectedId) ?? null;
  const selectedHerb = selectedId ? getPrintedCard(selectedId) : null;
  const stageSignature = garden.map((entry) => `${entry.herbId}:${entry.stage}`).join(',');

  // Pausing offscreen sprites is `PlantSprite`'s own job now (one shared observer; see
  // `sprite-visibility.ts`), so the bed no longer has to opt in.

  useEffect(() => {
    if (!ready) return;
    if (recordStages(garden).length === 0) return;
    const timer = setTimeout(clearAdvanced, 1200);
    return () => clearTimeout(timer);
    // `stageSignature` rather than `garden`: the array is rebuilt every render and would
    // re-run this on renders where not one plant changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stageSignature]);

  return (
    <main id="main" data-ground="midnight" data-palette="card" className="env-play d2-garden mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-extrabold text-gold-plate">My Garden</h1>
      <p className="mt-1 text-sm text-violet-300">
        Every plant you&apos;ve found, growing as you get to know it.
      </p>

      <FirstUseHint id="garden" />

      <p aria-live="polite" className="mt-4 text-xs font-semibold text-violet-200">
        {garden.length} of {PRINTED_DECK_SIZE} species planted
        {masteredCount > 0 && (
          <span className="text-violet-400"> · {masteredCount} flowering</span>
        )}
      </p>

      {/* The bed: fuller as the collection grows. */}
      <div data-tour="garden-bed" style={{ ['--d2-garden-art' as string]: `url(${assetPath('/env/garden22-empty.png')})` }} className="d2-garden-bed mt-4 min-h-64 overflow-hidden rounded-2xl p-4 pt-24">
        {!ready ? (
          <GrowthPlaceholder className="h-48" label="Loading your garden" />
        ) : garden.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-4xl" aria-hidden="true">
              <PlantdexIcon name="garden" />
            </p>
            <p className="mt-3 text-sm text-violet-200">Your garden is empty ground.</p>
            <p className="mt-1 text-sm text-violet-300">
              Every plant you discover takes root here.
            </p>
            {/*
              IT SENT AN EMPTY GARDEN TO AN EMPTY HERBDEX. A player looking at bare ground has
              discovered nothing — which means the collection this button opened was 45
              silhouettes and a 0% bar, a second empty page reached by following the only
              advice the first one gave. The action that actually plants something is the
              scanner, so that is where the one button on this state points. The copy above
              it is unchanged.
            */}
            <Link
              href="/scan"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-gold-500 px-5 text-sm font-bold text-violet-deep hover:bg-gold-400"
            >
              Scan a plant
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {garden.map(({ herbId, stage }) => {
              const herb = getPrintedCard(herbId);
              if (!herb) return null;
              const action = nextStageHint(stage);
              const flowering = stage === 'flowering';
              const advanced = justAdvanced.includes(herbId);
              return (
                <li key={herbId} id={`plant-${herbId}`}>
                  {/*
                    THE TILE LANDS ON THE TRACK, NOT THE TOP OF THE PAGE.

                    The line under each sprite already names the next step — "Learn its card",
                    "Find it again" — and tapping it opened a long plant page at the top,
                    leaving the player to find the panel that answers it eleven sections down.
                    The hash is `MasteryTrack`'s existing anchor, the same one the hero CTA and
                    the discovery celebration use, so all three land in one place.

                    Absent once flowering: `nextStageHint` is null there, and a finished plant
                    should open its card rather than a track with nothing left on it.
                  */}
                  <Link
                    href={action ? `/herbdex/${herb.id}#card-mastery` : `/herbdex/${herb.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      setPicked(herbId);
                    }}
                    aria-current={herbId === selectedId ? 'true' : undefined}
                    data-selected={herbId === selectedId ? 'true' : undefined}
                    className="d2-bed group relative flex flex-col items-center rounded-xl p-2 transition-colors"
                  >
                    {/* An earned Boss Form's tile gets a thin notched gold frame. It is an overlay
                        (absolute, no layout), so the tile keeps exactly the size and spacing of its
                        neighbours. STATIC, and only for a form the server recorded. */}
                    {bossForms.has(herbId) && (
                      <span aria-hidden="true" className="boss-frame" />
                    )}
                    {/* Every sprite gets the same box and stands on its bottom edge, so a
                        pine and a dandelion share one ground line and the bed reads as a
                        planting rather than a row of stickers. Growth is carried by the
                        DRAWING now, not by scaling one image up and down. */}
                    <span data-glow={bossForms.has(herbId) || flowering ? 'gold' : stage === 'growing' ? 'pink' : 'violet'} className="sprite-glow relative flex h-[106px] w-full items-end justify-center">
                      {/* An earned Boss Form stands on a mossy stone step with a gold rim: still,
                          and part of the bed rather than a trophy stand. */}
                      {bossForms.has(herbId) && <span aria-hidden="true" className="boss-pedestal" />}
                      {/* The Boss frame is wider than its tile below 380px (about 83px of ink in 61px at
                          320), so it is drawn at 80% there, standing on the same ground line. The art
                          is also left of centre in its own frame (ink spans 2%-78% of the width), so it
                          is nudged right until the mane and seed puffs sit inside the gold frame. */}
                      <span className={`relative z-10 flex h-full w-full items-end justify-center ${bossForms.has(herbId) ? 'origin-bottom translate-x-[9px] scale-[0.8] pb-1 min-[380px]:translate-x-[11px] min-[380px]:scale-100' : ''}`}>
                        <GrowthSprite
                          herb={herb}
                          stage={bossForms.has(herbId) ? 'boss' : stage}
                          advanced={advanced}
                        />
                      </span>
                    </span>

                    {/*
                      THE FINISHED STATE, AND IT IS STATIC. A mature plant is rooted, so it
                      stands on a lit strip of soil while the younger two do not. `soil-line`
                      already exists and is used by the profile's garden strip; nothing here
                      glows, pulses or loops, because the one thing that would cheapen
                      "finished" is making it flicker for as long as you look at it.
                    */}
                    {flowering && !bossForms.has(herbId) && (
                      <span aria-hidden="true" className="soil-line mt-0.5 h-0.5 w-10 rounded-full" />
                    )}

                    <span className="mt-1 line-clamp-2 w-full text-center text-xs leading-tight font-semibold break-words text-violet-100">
                      {herb.commonName}
                    </span>

                    {/*
                      TWO LINES, ANSWERING TWO QUESTIONS. The first says why this plant is at
                      this stage — the mastery word, not the growth word, because the drawing
                      already shows a sprout and repeating it teaches nothing. The second says
                      what moves it next, and is simply absent on a mastered card, which is
                      what makes a shorter tile read as a finished one.

                      NOT ALSO `sr-only`. The hint used to be screen-reader-only and invisible
                      to everyone else; duplicating it now that it is visible would just make a
                      screen reader say it twice. This IS the accessible text.
                    */}
                    <span
                      className={`text-center text-[0.72rem] ${
                        bossForms.has(herbId)
                          ? '-my-0.5 bg-gold-400 px-1.5 py-0.5 leading-none font-extrabold whitespace-nowrap text-plum-950 shadow-[0_2px_0_var(--color-wood-500)]'
                          : flowering
                            ? 'font-bold text-gold-300'
                            : 'text-violet-300'
                      }`}
                    >
                      {/* A Boss Form is the primary status when earned: one label, never "Mastered" and
                        "Boss Form" side by side. */}
                      {bossForms.has(herbId) && <Art name="crown" className="mr-1 hidden h-3 w-3 align-[-1px] min-[380px]:inline" />}
                      {bossForms.has(herbId)
                        ? 'Boss Form'
                        : MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[stage]]}
                    </span>

                    {action && (
                      <span className="text-center text-[0.72rem] text-violet-400">{action}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {garden.length > 0 && (
        <nav aria-label="Planted companions" className="d2-garden-list mt-3 rounded-2xl p-3">
          <p className="text-xs font-bold tracking-wide text-violet-300 uppercase">Your plants</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {garden.map(({ herbId, stage }) => {
              const herb = getPrintedCard(herbId);
              if (!herb) return null;
              return (
                <li key={herbId}>
                  <button
                    type="button"
                    aria-pressed={herbId === selectedId}
                    onClick={() => setPicked(herbId)}
                    className="d2-garden-chip tap-44 rounded-full px-3 text-xs font-semibold"
                  >
                    {herb.commonName} · {MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[stage]]}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {selectedHerb && selectedEntry && (
        <section aria-live="polite" aria-label="Selected plant" className="d2-garden-action mt-3 rounded-2xl p-4">
          <p className="font-display text-lg font-bold text-gold-plate">{selectedHerb.commonName}</p>
          <p className="text-sm text-violet-200">
            {MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[selectedEntry.stage]]}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {/* The existing mastery track on the card page; opening it records nothing. */}
            {selectedEntry.stage === 'sprout' && (
              <Link href={`/herbdex/${selectedHerb.id}#card-mastery`} className="ff-btn ff-btn--primary">
                Learn {selectedHerb.commonName}
              </Link>
            )}
            {selectedEntry.stage === 'growing' && (
              <Link href={`/herbdex/${selectedHerb.id}#card-mastery`} className="ff-btn ff-btn--primary">
                Master {selectedHerb.commonName}
              </Link>
            )}
            {selectedEntry.stage === 'flowering' && (
              <Link href="/scan" className="ff-btn ff-btn--primary">
                Scan a plant
              </Link>
            )}
            <Link href={`/herbdex/${selectedHerb.id}`} className="ff-btn ff-btn--secondary">
              Open {selectedHerb.commonName} profile
            </Link>
          </div>
        </section>
      )}

      {/* The three stages are already labelled under every sprite, so this says what the
          labels cannot: what moves a plant along, and that waiting never does. */}
      <div className="panel mt-4 p-4">
        <h2 className="text-xs font-bold tracking-wide text-violet-300 uppercase">
          How plants grow
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-violet-200">
          Find it — <strong className="text-gold-300">sprout</strong>. Learn its card —{' '}
          <strong className="text-gold-300">growing</strong>. Find it again —{' '}
          <strong className="text-gold-300">flowering</strong>.
        </p>
        <p className="mt-2 text-xs text-violet-400">
          Nothing grows by waiting. No watering, no timers. Your garden grows with every
          Plantdex collection.
        </p>
      </div>

      {/*
        The Garden's sibling, and the reason it belongs here rather than in the nav: this bed
        holds the 45 species that HAVE cards, and the obvious next question — "what about
        everything else I found?" — is asked standing in front of it. Six destinations
        already crowd a 390px bottom bar.
      */}
      <Link
        href="/seed-shelf"
        className="mt-4 flex min-h-14 items-center justify-between gap-3 rounded-xl border border-violet-700/60 bg-plum-800/50 p-4 transition-colors hover:border-violet-600 hover:bg-plum-600/40"
      >
        <span>
          <span className="block text-sm font-bold text-violet-100">Your Seed Shelf</span>
          <span className="block text-xs text-violet-300">
            Plants you&apos;ve found that aren&apos;t cards yet, kept as seed packets
          </span>
        </span>
        <span aria-hidden="true" className="text-gold-400">
          &rarr;
        </span>
      </Link>

      {/*
        SEASONS LOST ITS NAV SLOT AND LANDED HERE, for the same reason the Seed Shelf never had
        one: the question it answers is asked while looking at the beds. A garden showing four
        plants out of forty-five invites exactly one question — when can I find the others —
        and this is the answer to it.

        DELIBERATELY NOT "WHAT'S IN SEASON NOW". The page groups all four seasons and prints
        "typical, not exact ... a guide to when to start looking, not a harvesting schedule";
        it reads no clock and does not mark the current season. A link promising what is in
        season NOW would promise the one thing that page refuses to say, and the wording here
        is its own subtitle rather than a second claim free to disagree with it.
      */}
      <Link
        href="/seasons"
        className="mt-3 flex min-h-14 items-center justify-between gap-3 rounded-xl border border-violet-700/60 bg-plum-800/50 p-4 transition-colors hover:border-violet-600 hover:bg-plum-600/40"
      >
        <span>
          <span className="block text-sm font-bold text-violet-100">What&apos;s in season</span>
          <span className="block text-xs text-violet-300">
            Every card grouped by when it&apos;s typically easiest to find
          </span>
        </span>
        <span aria-hidden="true" className="text-gold-400">
          &rarr;
        </span>
      </Link>
    </main>
  );
}
