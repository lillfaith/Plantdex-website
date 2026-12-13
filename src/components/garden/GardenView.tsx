'use client';

import { WorldHeader } from '../world/WorldHeader';
import { GardenFoliage } from '../ui/GardenFoliage';
import '@/components/scan/restore-lane2.css';
import { useCallback, useEffect, useRef, useState } from 'react';

import Link from 'next/link';
import { COLLECTIBLE_CARDS, getCollectibleCard, collectibleCardsInDeckOrder } from '@/lib/deck';
import { useHerbdex } from '@/state/HerbdexProvider';
import { buildGarden, nextStageHint, MASTERY_BY_GARDEN_STAGE } from '@/lib/garden';
import { MASTERY_STAGE_LABEL } from '@/lib/mastery';
import { clearAdvanced, recordStages, useGardenMoments } from '@/lib/garden-moments';
import { GrowthSprite } from './GrowthSprite';
import { PlantSprite } from '../PlantSprite';
import { PixelIsland } from '../game/PixelIsland';
import { companionAvailable } from '@/lib/plant-sprites';
import { BEDS, BEDS_PER_SCENE, FILL_ORDER, SCENE_H, SCENE_W, sceneFor } from '@/lib/garden-scene';
import { hasStageArt, spriteFor } from '@/lib/plant-sprites';
import { useAuth } from '@/state/AuthProvider';
import { useBossForms } from '@/lib/boss-forms';
import { GrowthPlaceholder } from '../GrowthLoader';
import { StickyAction } from '../ui/StickyAction';
import { assetPath } from '@/lib/asset-path';
import { plantIdFromHash } from '@/lib/card-reveal-beats';
import { gardenNextStep } from '@/lib/garden-next-step';
import { herbalismHref, plantingFromSearch, revealFromSearch } from '@/lib/planting';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { PlantingAnimation } from './PlantingAnimation';
import { useGardenLight, useGardenSky } from './useGardenSky';
import { useGardenWeather } from './useGardenWeather';
import { SKY_PHASES } from '@/lib/garden-sky';
import './garden-sky.css';
import { PlantingCardReveal } from './PlantingCardReveal';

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

  const order = collectibleCardsInDeckOrder().map((herb) => herb.id);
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
  const [page, setPage] = useState<number | null>(null);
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
    tile?.focus({ preventScroll: true });
  }, [ready, plantedKey]);
  // Contextual selection: tapping a bed selects its plant; the action panel below answers for it.
  const selectedId =
    garden.find((entry) => entry.herbId === picked)?.herbId ?? garden[0]?.herbId ?? null;
  const selectedEntry = garden.find((entry) => entry.herbId === selectedId) ?? null;
  const selectedHerb = selectedId ? getCollectibleCard(selectedId) : null;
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

  // PLANT IN GARDEN. `?planting=<id>` is a one-shot: it opens the plant's own bed page (the selection below does that), plays the 2.2 s animation over the
  // bed once, then leaves the plant selected with an optional "Learn my new card" prompt. The parameter is removed at once, so a reload or a later visit
  // shows the finished garden. Nothing is saved or awarded: the plant is in the bed because its card is in the collection.
  const [planting, setPlanting] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const sky = useGardenSky();
  const light = useGardenLight();
  const weather = useGardenWeather();
  // From the Seed Shelf the plant's card pops up first; planting begins when it is dismissed or its hold ends.
  const [revealing, setRevealing] = useState<string | null>(null);
  const handled = useRef(false);
  const afterPlanting = useCallback((id: string, stage: string | undefined) => {
    setPlanting(null);
    setPrompt(stage === 'sprout' ? id : null);
  }, []);
  useEffect(() => {
    if (!ready || handled.current) return;
    const id = plantingFromSearch(window.location.search);
    if (!id) return;
    const withReveal = revealFromSearch(window.location.search);
    handled.current = true;
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
    const entry = garden.find((e) => e.herbId === id);
    if (!entry) return; // not collected: there is nothing to plant
    // A one-shot read of the URL (an external system) at arrival, guarded by `handled`; it cannot cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicked(id);
    setPage(null);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) afterPlanting(id, entry.stage);
    else if (withReveal) setRevealing(id);
    else setPlanting(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, plantedKey]);

  const total = garden.length;
  const scenes = Math.max(1, Math.ceil(total / BEDS_PER_SCENE));
  const selectedIndex = garden.findIndex((entry) => entry.herbId === selectedId);
  const scene = Math.min(page ?? (selectedIndex >= 0 ? Math.floor(selectedIndex / BEDS_PER_SCENE) : 0), scenes - 1);
  const onScene = garden.slice(scene * BEDS_PER_SCENE, (scene + 1) * BEDS_PER_SCENE);
  const art = sceneFor(onScene.length);
  const select = (id: string) => {
    setPicked(id);
    setPage(null);
  };
  // A mastered selection offers the best next step among the player's other planted companions (see `garden-next-step.ts`); with none, the habitats.
  const nextStep = selectedEntry?.stage === 'flowering' ? gardenNextStep(garden, selectedEntry.herbId) : null;
  const nextHerb = nextStep ? getCollectibleCard(nextStep.herbId) : null;
  const nextAction =
    nextStep && nextHerb
      ? nextStep.kind === 'find'
        ? { href: '/scan', label: `Find ${nextHerb.commonName} again` }
        : { href: `/herbdex/${nextHerb.id}#card-mastery`, label: `Learn ${nextHerb.commonName}` }
      : null;
  const primary = selectedHerb && selectedEntry
    ? selectedEntry.stage === 'sprout'
      ? { href: `/herbdex/${selectedHerb.id}#card-mastery`, label: `Learn ${selectedHerb.commonName}` }
      : selectedEntry.stage === 'growing'
        ? { href: '/scan', label: `Find ${selectedHerb.commonName} again` }
        : nextAction ?? { href: '/habitats/', label: 'Explore habitats' }
    : { href: '/scan', label: 'Scan a plant' };
  const stageIdx = selectedEntry ? (selectedEntry.stage === 'sprout' ? 0 : selectedEntry.stage === 'growing' ? 1 : 2) : -1;

  return (
    <main id="main" data-ground="midnight" data-restore="v1" data-l2="garden" className="env-play d2-garden mx-auto max-w-[520px]" style={{ paddingBottom: 'var(--d2-clear-b)' }}>
      <WorldHeader active="garden" />
      {/* THE ENVIRONMENT IS THE PAGE. The approved scene is a single 130x206 pixel painting with six beds; plants stand in
          the beds at the approved sprite scale, and the title sits in its sky. */}
      <div
        data-tour="garden-bed"
        className="d2-gscene"
        data-sky={sky}
        data-weather={weather ?? undefined}
        style={{ ['--garden-art' as string]: `url(${assetPath(`/env/garden22-${art.art}-sky.png`)})`, ['--garden-light' as string]: light }}
      >
        {/* The sky, behind the scenery: one layer per phase, only the current one showing. Then the scenery art with its sky cut out. */}
        {SKY_PHASES.map((phase) => (
          <span
            key={phase}
            aria-hidden="true"
            className="d2-gscene__skyfx"
            data-phase={phase}
            style={{ ['--skyfx' as string]: `url(${assetPath(`/env/garden22-skyfx-${phase}.png`)})` }}
          />
        ))}
        <span aria-hidden="true" className="d2-gscene__skyclouds" style={{ ['--skyclouds' as string]: `url(${assetPath('/env/garden22-skyfx-clouds-day.png')})` }} />
        {/* Weather over the time-of-day sky, behind the scenery: clouds, rain, snow, wind or storm per phase, only when a fresh, reliable observation says so. Art only.
            Clear is the sun's rays by day and nothing else (the sky already holds the sun, moon and stars). */}
        {weather && SKY_PHASES.filter((phase) => weather !== 'clear' || phase === 'day').map((phase) => (
          <span
            key={`wx-${weather}-${phase}`}
            aria-hidden="true"
            className="d2-gscene__wx"
            data-phase={phase}
            data-wx={weather}
            style={{ ['--wx' as string]: `url(${assetPath(`/env/garden22-wx-${weather}-${phase}.png`)})` }}
          />
        ))}
        {(weather === 'rain' || weather === 'thunder') && <span aria-hidden="true" className="d2-gscene__rain" style={{ ['--drops' as string]: `url(${assetPath('/env/garden22-wx-drops.png')})` }} />}
        {weather === 'thunder' && <span aria-hidden="true" className="d2-gscene__bolt" style={{ ['--bolt' as string]: `url(${assetPath('/env/garden22-wx-bolt.png')})` }} />}
        {weather === 'snow' && <span aria-hidden="true" className="d2-gscene__flakes" style={{ ['--flakes' as string]: `url(${assetPath('/env/garden22-wx-flakes.png')})` }} />}
        {weather === 'windy' && <span aria-hidden="true" className="d2-gscene__streaks" style={{ ['--streaks' as string]: `url(${assetPath('/env/garden22-wx-streaks.png')})` }} />}
        <span aria-hidden="true" className="d2-gscene__art" />
        <div className="d2-gscene__title">
          <h2 className="d2-display">Your Garden</h2>
          <p aria-live="polite" className="d2-body">
            {ready ? (total === 0 ? 'Nothing planted yet' : `${total} ${total === 1 ? 'plant' : 'plants'} growing`) : 'Loading your garden'}
            <span className="sr-only">
              {' '}
              {total} of {COLLECTIBLE_CARDS.length} species planted{masteredCount > 0 ? `, ${masteredCount} flowering` : ''}
            </span>
          </p>
        </div>
        <GardenFoliage />
        {art.extraSoil.map((bedId) => {
          const b = BEDS[bedId]!;
          return (
            <span
              key={bedId}
              aria-hidden="true"
              className="d2-gscene__soil"
              style={{ left: `${(b.bed[0] / SCENE_W) * 100}%`, top: `${(b.bed[1] / SCENE_H) * 100}%`, width: `${(b.size[0] / SCENE_W) * 100}%`, height: `${(b.size[1] / SCENE_H) * 100}%` }}
            />
          );
        })}
        {ready &&
          onScene.map(({ herbId, stage }, i) => {
            const herb = getCollectibleCard(herbId);
            if (!herb) return null;
            const bed = BEDS[FILL_ORDER[i]!]!;
            const drawStage = bossForms.has(herbId) ? 'boss' : stage;
            const sprite = spriteFor(herbId, hasStageArt(herbId, drawStage) ? drawStage : 'flowering');
            if (!sprite) {
              // ART PENDING: the bed still holds the planted seed, so a collected plant is never an empty bed.
              return (
                <button
                  key={herbId}
                  type="button"
                  id={`plant-${herbId}`}
                  className="d2-gscene__seed"
                  aria-pressed={herbId === selectedId}
                  aria-label={`${herb.commonName}, planted seed, art coming soon`}
                  data-selected={herbId === selectedId ? 'true' : undefined}
                  data-planting={planting === herbId ? 'true' : undefined}
                  onClick={() => select(herbId)}
                  style={{ left: `${(bed.foot[0] / SCENE_W) * 100}%`, top: `${(bed.foot[1] / SCENE_H) * 100}%` }}
                />
              );
            }
            const selected = herbId === selectedId;
            const word = bossForms.has(herbId) ? 'Boss Form' : MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[stage]];
            return (
              <button
                key={herbId}
                type="button"
                id={`plant-${herbId}`}
                className="d2-gscene__plant"
                aria-pressed={selected}
                aria-label={`${herb.commonName}, ${word}`}
                data-selected={selected ? 'true' : undefined}
                data-planting={planting === herbId ? 'true' : undefined}
                onClick={() => select(herbId)}
                style={{
                  left: `${(bed.foot[0] / SCENE_W) * 100}%`,
                  top: `${(bed.foot[1] / SCENE_H) * 100}%`,
                  ['--fw' as string]: sprite.frameWidth,
                  ['--fh' as string]: sprite.frameHeight,
                  // Stand the INK on the bed, not the frame: feet at the bed's foot point, ink centred on it.
                  ['--cx' as string]: ((sprite.content?.left ?? 0) + (sprite.content?.right ?? 1)) / 2,
                  ['--cb' as string]: sprite.content?.bottom ?? 1,
                }}
              >
                {bossForms.has(herbId) && <span aria-hidden="true" className="boss-pedestal" />}
                {bossForms.has(herbId) && <span aria-hidden="true" className="boss-frame" />}
                <GrowthSprite herb={herb} stage={drawStage} advanced={justAdvanced.includes(herbId)} />
                {selected && <span aria-hidden="true" className="d2-gscene__mark" />}
              </button>
            );
          })}
        {ready &&
          onScene.map(({ herbId }, i) => {
            const herb = getCollectibleCard(herbId);
            if (!herb) return null;
            const bed = BEDS[FILL_ORDER[i]!]!;
            return (
              <span
                key={herbId}
                aria-hidden="true"
                className="d2-gscene__stake"
                style={{ left: `${((bed.foot[0] + 8) / SCENE_W) * 100}%`, top: `${((bed.foot[1] + 2) / SCENE_H) * 100}%` }}
              >
                #{String(herb.cardNumber).padStart(2, '0')}
              </span>
            );
          })}
        {ready &&
          planting &&
          onScene.map(({ herbId, stage }, i) => {
            if (herbId !== planting) return null;
            const herb = getCollectibleCard(herbId);
            if (!herb) return null;
            const bed = BEDS[FILL_ORDER[i]!]!;
            const drawStage = bossForms.has(herbId) ? 'boss' : stage;
            const artPending = !spriteFor(herbId, hasStageArt(herbId, drawStage) ? drawStage : 'flowering');
            return (
              <span key={`fx-${herbId}`} aria-hidden="true" className="absolute" style={{ left: `${(bed.foot[0] / SCENE_W) * 100}%`, top: `${(bed.foot[1] / SCENE_H) * 100}%`, zIndex: 6 }}>
                <PlantingAnimation scientificName={herb.scientificName} artPending={artPending} onDone={() => afterPlanting(herbId, stage)} />
              </span>
            );
          })}
      </div>
      {revealing && getCollectibleCard(revealing) && (
        <PlantingCardReveal
          herb={getCollectibleCard(revealing)!}
          onContinue={() => {
            setPlanting(revealing);
            setRevealing(null);
          }}
        />
      )}
      <p className="sr-only" role="status">
        {planting && selectedHerb ? `Planting ${selectedHerb.commonName}.` : prompt && selectedHerb ? `${selectedHerb.commonName} is planted.` : ''}
      </p>
      {prompt && prompt === selectedId && selectedHerb && (
        <div className="plant-prompt" data-planting-prompt="true">
          <Link href={herbalismHref(prompt)} className="plant-prompt__link">
            Learn my new card
          </Link>
          <button type="button" className="plant-prompt__close" aria-label="Dismiss" onClick={() => setPrompt(null)}>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      )}

      {scenes > 1 && (
        <div className="d2-gpager px-4" role="group" aria-label="Garden pages">
          <button type="button" className="d2-btn d2-btn--secondary !w-auto" disabled={scene === 0} onClick={() => setPage(scene - 1)}>
            Earlier plants
          </button>
          <span className="d2-cap" aria-live="polite">Bed set {scene + 1} of {scenes}</span>
          <button type="button" className="d2-btn d2-btn--secondary !w-auto" disabled={scene >= scenes - 1} onClick={() => setPage(scene + 1)}>
            More plants
          </button>
        </div>
      )}

      {/* ONE CONSOLIDATED DETAIL for whichever plant is selected: who it is, where it is on the way, what moves it next. */}
      <section aria-live="polite" aria-label="Selected plant" className="d2-gsheet px-4">
        {!ready ? (
          <GrowthPlaceholder className="h-24" label="Loading your garden" />
        ) : total === 0 || !selectedHerb || !selectedEntry ? (
          <div data-empty="true">
            <p className="d2-title">Your garden is empty ground.</p>
            <p className="d2-body mt-2 text-violet-200">Every plant you discover takes root here.</p>
            {/* WHAT IT BECOMES: the existing three growth stages of one deck plant, labelled as an example. Each
                stage follows the card: found, learned, mastered. No timer, nothing grows by waiting. */}
            <ul aria-label="Example: how a plant grows here" className="mt-3 flex items-end justify-between gap-2" data-garden-example="true">
              {([['sprout', 'Found'], ['growing', 'Learned'], ['flowering', 'Mastered']] as const).map(([stage, label]) => (
                <li key={stage} className="min-w-0 flex-1 text-center">
                  <PlantSprite herbId="taraxacum-officinale" stage={stage} fit alt="" className="mx-auto w-3/4" />
                  <span className="d2-cap block">{label}</span>
                </li>
              ))}
            </ul>
            <p className="d2-cap mt-1">Example. A plant you find takes root, and grows as you learn and master its card.</p>
            {/* The action that plants something is the scanner, not an empty Collection. */}
          </div>
        ) : (
          <>
            <div className="d2-gsel">
              <Link href={`/herbdex/${selectedHerb.id}`} className="d2-gsel__art" aria-label={`Open the ${selectedHerb.commonName} card`}>
                {companionAvailable(selectedHerb.id) ? (
                  <>
                    <div className="d2-gsel__sprite">
                      <PlantSprite herbId={selectedHerb.id} stage={selectedEntry.stage} fit frozen alt="" />
                    </div>
                    <PixelIsland className="relative z-0" />
                  </>
                ) : (
                  <span className="d2-gsel__soon"><CompanionPlaceholder alt="" className="h-full w-full" /></span>
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="d2-title min-w-0 break-words">
                    {selectedHerb.commonName}
                    <span className="d2-gsheet__num"> #{String(selectedHerb.cardNumber).padStart(2, '0')}</span>
                  </h2>
                </div>
                <p className="font-botanical text-xs text-violet-200 italic">{selectedHerb.scientificName}</p>
                <p className="d2-gsel__stage" data-stage={selectedEntry.stage}>
                  {bossForms.has(selectedHerb.id) ? 'Boss Form' : MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[selectedEntry.stage]]}
                  {!companionAvailable(selectedHerb.id) && <span> · Companion coming soon</span>}
                </p>
                <Link href={`/herbdex/${selectedHerb.id}`} className="d2-gsel__card">
                  Open card
                </Link>
              </div>
            </div>
            <ol aria-label="Growth" className="d2-gtrack">
              {['Found', 'Learned', 'Mastered'].map((label, i) => (
                <li key={label} data-state={i < stageIdx ? 'done' : i === stageIdx ? 'current' : 'todo'} aria-current={i === stageIdx ? 'step' : undefined}>
                  <i aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ol>
            <p className="d2-body d2-gsheet__next">
              {bossForms.has(selectedHerb.id) ? 'Boss Form earned. ' : ''}
              {nextStageHint(selectedEntry.stage) ?? (nextAction ? `Mastered. Next up: ${nextAction.label}.` : 'Mastered. Explore the habitats to find where your next plant grows.')}
            </p>
          </>
        )}
      </section>

      {ready && (
        <StickyAction label="Garden action">
          {selectedHerb && selectedEntry && (
            <p className="d2-gstrip" data-garden-strip="true">
              <strong>{selectedHerb.commonName}</strong>
              <span> · {bossForms.has(selectedHerb.id) ? 'Boss Form' : MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[selectedEntry.stage]]}</span>
              <span className="d2-gstrip__next"> · {nextStageHint(selectedEntry.stage) ?? (nextAction ? `Next: ${nextAction.label}` : 'Time to explore')}</span>
            </p>
          )}
          <Link href={primary.href} className="d2-btn d2-btn--primary">
            {primary.label}
          </Link>
        </StickyAction>
      )}

      <div className="px-4">

      {total > 0 && (
        <details className="d2-glist mt-4">
          <summary className="d2-label">All your plants ({total})</summary>
          <nav aria-label="Planted companions">
            <ul className="mt-2 flex flex-wrap gap-2">
              {garden.map(({ herbId, stage }) => {
                const herb = getCollectibleCard(herbId);
                if (!herb) return null;
                return (
                  <li key={herbId}>
                    <button type="button" aria-pressed={herbId === selectedId} onClick={() => select(herbId)} className="d2-garden-chip tap-44 rounded-full px-3 text-xs font-semibold">
                      {herb.commonName} · {MASTERY_STAGE_LABEL[MASTERY_BY_GARDEN_STAGE[stage]]}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </details>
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
          <strong className="text-gold-300">mastered</strong>.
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
      </div>
    </main>
  );
}
