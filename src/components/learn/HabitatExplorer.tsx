'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { assetPath } from '@/lib/asset-path';
import { PlantSprite } from '@/components/PlantSprite';
import { hasSprite } from '@/lib/plant-sprites';
import { PlantdexIcon } from '@/components/icons/PlantdexIcon';
import { HABITAT_VIEW_COPY, type HabitatTile } from '@/lib/habitat-view-model';
import { exploreHabitats } from '@/lib/region-explore';
import { RECORDED_COPY } from '@/lib/regional-nearby';
import { useRegionScope } from '@/lib/region-scope';
import { selectionPhrase } from '@/lib/region-selection';
import { useRegionSelection } from '@/lib/region-selection-store';
import { StatePicker } from '@/components/quests/StatePicker';
import { NoteworthyPlants } from '@/components/regional/NoteworthyPlants';
import { useActiveQuest } from '@/components/quests/useActiveQuest';
import { HabitatTrailMap, HabitatTrailProgress } from '@/components/quests/HabitatTrailMap';
import { habitatTrailView } from '@/lib/habitat-trail-view';
import { georgiaQuestPreviewEnabled } from '@/lib/region-quest';
import { stateByCode } from '@/lib/species-regions';
import { plantsFoundLabel } from '@/lib/explore-browse';
import { useHerbdex } from '@/state/HerbdexProvider';
import type { AtlasBand } from './ExploreAtlas';

/**
 * EXPLORE HABITATS (restore/v1 lane 1): the approved habitat-explorer structure in the restored plum language.
 *
 * Reuses the real `habitatsViewModel` through `exploreHabitats`, fed by the player's region selection (any of the ten regions, an optional state, or Everywhere) and the
 * existing habitat art. A compact selector chooses the habitat, the band shows collected out of the recorded total with a completion mark, then a three-column grid: a plant you have collected shows its companion;
 * one you have not is a MYSTERY card (a generic keyhole and its card number, never its name or silhouette). ONE next action per habitat. A bottom sheet explains
 * statewide records, regions, typical habitats and your own sightings. Reads discoveries only; writes nothing, awards nothing.
 */

/** What the regional lists are, in words. The full method, sources and gaps are in docs/release/expansion/regional-sources.md. */
const REGION_DATA_NOTE =
  'Source: GBIF occurrence records and WCVP state lists, checked against the ten regions. Recorded often means strong records in states that lie mostly inside the region; ' +
  'recorded only occasionally means records in part of it. Where the records have not been gathered yet a plant is simply not listed for that region. ' +
  'Records show a plant has been recorded somewhere in a region, not where you are, and this list is not an identification guide.';

function Check() {
  return (
    <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square">
      <polyline points="1.5,5.5 4,8 8.5,2" />
    </svg>
  );
}

/** Where the recognisable scenery sits vertically in each habitat panorama, so the zoomed right-hand crop keeps it in view. */
const TILE_FOCUS_Y: Record<string, number> = { woodland: 75, meadow: 55, wetland: 60, wayside: 50, garden: 60 };

function Tile({ tile, onOpen }: { tile: HabitatTile; onOpen: (t: HabitatTile) => void }) {
  const got = tile.status === 'collected';
  const num = String(tile.cardNumber).padStart(2, '0');
  return (
    <button
      type="button"
      onClick={() => onOpen(tile)}
      aria-label={got ? `${tile.commonName}, ${HABITAT_VIEW_COPY.collected}` : `Card ${num}, ${HABITAT_VIEW_COPY.notFound}`}
      className={`hx-tile ${got ? 'hx-tile--got' : 'hx-tile--mystery'} ${tile.recordedOccasionally ? 'hx-tile--rare' : ''}`}
    >
      <span className="flex h-16 w-full items-end justify-center">
        {got ? (
          <span className="block w-14">
            <PlantSprite herbId={tile.herbId} alt="" stage="flowering" fit frozen />
          </span>
        ) : (
          hasSprite(tile.herbId) ? (
            <span className="block w-14">
              <PlantSprite herbId={tile.herbId} alt="" stage="flowering" fit frozen className="plant-silhouette" />
            </span>
          ) : (
            <PlantdexIcon name="locked" className="mb-3 text-3xl text-plum-950/40" aria-hidden="true" />
          )
        )}
      </span>
      <span className="mt-1 text-[0.8rem] leading-tight font-bold">{got ? tile.commonName : `No. ${num}`}</span>
      {!got && <span className="text-[0.72rem] leading-tight font-semibold opacity-80">Not found yet</span>}
      {got && (
        <span aria-hidden="true" className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-violet-deep">
          <Check />
        </span>
      )}
    </button>
  );
}

export function HabitatExplorer({ bands }: { bands: AtlasBand[] }) {
  const { state, ready } = useHerbdex();
  const { selection, ready: selectionReady } = useRegionSelection(useRegionScope());
  const view = useMemo(() => exploreHabitats(state.discoveries, selection), [state.discoveries, selection]);
  const { vm, objective } = view;
  const scoped = vm.scope.mode !== 'all' || selection.state !== null;
  const [idx, setIdx] = useState(0);
  // Browse (five tiles) or one habitat's plant list. Opening a tile is the only way into the list.
  const [screen, setScreen] = useState<'browse' | 'habitat'>('browse');
  const quest = useActiveQuest();
  const [sheet, setSheet] = useState<HabitatTile | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = (t: HabitatTile | null, aboutOpen = false) => {
    setSheet(t);
    if (t || aboutOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  };

  // THE HABITAT TRAIL MAP (behind the same preview flag as the rest of the Georgia trail). A different system from the five cards below it: the trail asks for one plant in each habitat,
  // the cards count every eligible species in each, for the selected region. Both read the same discovery records.
  const trailOn = georgiaQuestPreviewEnabled();
  const sections = vm.habitats;
  // COMPLETED, NOT EXPLORED: a habitat counts when EVERY plant recorded for it in the player's region has been found (the same "x of y plants found" the cards below show).
  const completedHabitats = useMemo(() => sections.filter((s) => s.count.total > 0 && s.count.collected >= s.count.total).map((s) => s.habitat as string), [sections]);
  const trail = useMemo(
    () => (trailOn ? habitatTrailView({ stateCode: selection.state, discoveries: state.discoveries, completedHabitats }) : null),
    [trailOn, selection.state, state.discoveries, completedHabitats],
  );
  const openHabitat = (habitat: string) => {
    const i = sections.findIndex((x) => x.habitat === habitat);
    if (i < 0) return;
    setIdx(i);
    setScreen('habitat');
    document.getElementById('atlas')?.scrollIntoView({ block: 'start' });
  };
  const noTrailLine = stateByCode(selection.state)?.name ? `${stateByCode(selection.state)!.name} doesn\u2019t have a habitat trail yet.` : 'Choose a state to see its habitat trail.';
  const sec = sections[idx];
  const band = sec ? bands.find((b) => b.habitat === sec.habitat) : undefined;
  if (!sec) return null;
  const done = sec.count.collected;
  const total = sec.count.total;
  const complete = ready && total > 0 && done >= total;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const regular = sec.tiles.filter((t) => !t.recordedOccasionally);
  const occasional = sec.tiles.filter((t) => t.recordedOccasionally);
  const note = REGION_DATA_NOTE;
  const inBands = new Set(sections.flatMap((x) => x.tiles.map((t) => t.herbId))).size;
  const unclassified = vm.total.total - inBands;

  return (
    <section id="atlas" aria-labelledby="atlas-heading" className="px-4 pt-5" data-habitat-explorer>
      {screen === 'browse' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h2 id="atlas-heading" className="font-display text-xl leading-tight font-extrabold text-violet-50">{trailOn ? 'Habitat Trail' : 'Habitats'}</h2>
            <StatePicker />
          </div>

          {trailOn && (
            <section aria-labelledby="atlas-heading" className="mt-3" data-habitat-trail={trail ? 'map' : 'none'}>
              {trail ? (
                <>
                  <HabitatTrailMap trail={trail} onSelect={openHabitat} />
                  {ready && <HabitatTrailProgress done={trail.done} total={trail.total} word="completed" />}
                </>
              ) : (
                selectionReady && <p className="text-sm text-violet-200" data-no-trail>{noTrailLine}</p>
              )}
            </section>
          )}

          {trailOn ? <h2 className="font-display mt-5 text-xl leading-tight font-extrabold text-violet-50" data-explore-habitats-heading>Explore Habitats</h2> : <NoteworthyPlants />}

          {vm.message && vm.state !== 'ready' && (
            <p role="status" className="mt-3 rounded-xl border border-violet-500/40 bg-plum-950/40 px-3 py-2 text-sm text-violet-100">{vm.message}</p>
          )}

          <ul className="mt-3 grid grid-cols-1 gap-2" aria-label="Habitats" data-habitat-tiles>
            {sections.map((s, i) => {
              const current = !trailOn && selection.state === 'GA' && quest?.next?.habitat === s.habitat;
              return (
                <li key={s.habitat}>
                  <button
                    type="button"
                    onClick={() => {
                      setIdx(i);
                      setScreen('habitat');
                      document.getElementById('atlas')?.scrollIntoView({ block: 'start' });
                    }}
                    aria-label={`${s.label}, ${plantsFoundLabel(s.count.collected, s.count.total)}${current || (trailOn && trail?.recommended === s.habitat) ? ', next trail habitat' : ''}. Open plant list`}
                    data-habitat-tile={s.habitat}
                    className="relative flex min-h-20 w-full items-center overflow-hidden rounded-2xl border border-violet-500/40 p-3 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 [image-rendering:pixelated]"
                      style={{
                        backgroundImage: `url(${assetPath(`/env/habitats/habitat-${s.habitat}.png`)})`,
                        backgroundRepeat: 'no-repeat',
                        // The scenery sits on the right: the panorama is zoomed and anchored there, and the fade below covers its left.
                        backgroundSize: '120% auto',
                        backgroundPosition: `100% ${TILE_FOCUS_Y[s.habitat] ?? 60}%`,
                      }}
                    />
                    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-plum-950 via-plum-950/75 to-plum-950/0" />
                    <span className="relative min-w-0 flex-1">
                      <span className="block font-display text-lg leading-tight font-extrabold text-gold-plate">{s.label}</span>
                      <span className="block text-sm font-semibold text-violet-50 tabular-nums">{ready ? plantsFoundLabel(s.count.collected, s.count.total) : `${s.count.total} recorded`}</span>
                      {current && (
                        <span className="mt-1 inline-block rounded-full bg-gold-500 px-2 py-0.5 text-[0.72rem] font-extrabold text-violet-deep" data-current-trail-stop>
                          Current trail stop
                        </span>
                      )}
                    </span>
                    <span aria-hidden="true" className="relative pl-2 text-xl text-violet-100">&rsaquo;</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {trailOn ? (
            <>
              <NoteworthyPlants />
              <details className="mt-4 rounded-xl border border-violet-500/30 bg-plum-950/40 px-3" data-about-habitat-data>
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-gold-300">About habitat data</summary>
                <p className="pb-3 text-xs leading-relaxed text-violet-300" data-region-data-note>{note}</p>
              </details>
            </>
          ) : (
            <p className="mt-3 text-xs leading-relaxed text-violet-300" data-region-data-note>{note}</p>
          )}
        </>
      ) : (
        <>
          <button type="button" onClick={() => setScreen('browse')} className="tap-44 inline-flex items-center gap-1 text-sm font-bold text-gold-300" data-habitats-back>
            <span aria-hidden="true">&lsaquo;</span> All habitats
          </button>
          <h2 id="atlas-heading" className="font-display text-xl leading-tight font-extrabold text-violet-50">{sec.label}</h2>
          <p className="mt-1 text-sm leading-relaxed text-violet-200">
            {scoped ? `Plants recorded in ${selectionPhrase(selection)}, by where they usually grow.` : 'Every plant in the collection, by where it usually grows.'}{' '}
            <button type="button" onClick={() => open(null, true)} className="tap-44 inline-flex items-center font-bold text-gold-300 underline underline-offset-2">
              About this data
            </button>
          </p>
          {objective.steps > 0 && (
            <p className="mt-2 text-xs leading-snug text-violet-300" data-region-objective>
              {objective.started} of {objective.steps} habitats have a plant found{scoped ? ' in this selection' : ''}.
            </p>
          )}
      {/* The selected habitat: the existing art, then collected out of recorded with a completion mark. */}
      <div className="mt-3 overflow-hidden rounded-2xl border border-violet-500/40">
        {band && (
          <span className="d2-band__art block" style={{ ['--crop' as string]: band.crop }} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, pixel art, sized by CSS */}
            <img className="d2-band__pano" src={assetPath(`/env/habitats/habitat-${band.habitat}.png`)} alt="" />
            {band.flora.map((f) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f.name} className="d2-band__flora" src={assetPath(`/env/habitats/flora-${f.name}.png`)} alt="" style={{ width: `${(f.width / 390) * 100}%`, left: `${(f.left / 390) * 100}%` }} />
            ))}
            <span className="d2-band__fade" />
            <span className="d2-band__name font-display text-3xl font-extrabold text-gold-plate">{sec.label}</span>
          </span>
        )}
        <div className="bg-plum-900/90 px-3 pt-2 pb-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-extrabold text-violet-50">
              {ready ? HABITAT_VIEW_COPY.count(done, total) : `${total} recorded`}
            </p>
            {complete ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-2.5 py-0.5 text-xs font-extrabold text-violet-deep">
                <Check /> Complete
              </span>
            ) : (
              <span className="text-sm font-bold text-violet-200 tabular-nums">{pct}%</span>
            )}
          </div>
          <div role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} aria-label={HABITAT_VIEW_COPY.count(done, total)} className="rh-xp mt-1.5">
            <i className="path-fill" style={{ ['--fill' as string]: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-violet-300">{sec.count.scopeLabel}</p>
          {unclassified > 0 && (
            <p className="mt-1 text-xs text-violet-300">
              {unclassified} {unclassified === 1 ? 'plant has' : 'plants have'} no habitat class yet and {unclassified === 1 ? 'is' : 'are'} counted in the total only.
            </p>
          )}
        </div>
      </div>

      <ul className="mt-3 grid grid-cols-3 gap-2" aria-label={`${sec.label} plants`}>
        {regular.map((t) => (
          <li key={t.herbId}><Tile tile={t} onOpen={(x) => open(x)} /></li>
        ))}
      </ul>
      {occasional.length > 0 && (
        <>
          <h3 className="mt-4 text-[0.72rem] font-extrabold tracking-[0.12em] text-violet-100 uppercase">{RECORDED_COPY.occasionalLabel(selectionPhrase(selection) || 'this selection')}</h3>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {occasional.map((t) => (
              <li key={t.herbId}><Tile tile={t} onOpen={(x) => open(x)} /></li>
            ))}
          </ul>
        </>
      )}

      {/* ONE next action for this habitat. */}
      <Link
        href={complete ? '/herbdex' : '/scan'}
        onClick={() => {
          if (!complete) return;
          try {
            sessionStorage.setItem('plantdex.collection.view', JSON.stringify({ habitat: sec.habitat }));
          } catch {
            /* the Collection simply opens unfiltered */
          }
        }}
        className="rh-btn mt-4"
      >
        {complete ? `See ${sec.label} cards in your Collection` : `Find a ${sec.label.toLowerCase()} plant`}
      </Link>
      {!complete && (
        <p className="mt-1 text-center text-sm text-violet-200">
          <Link
            href="/herbdex"
            onClick={() => {
              try {
                sessionStorage.setItem('plantdex.collection.view', JSON.stringify({ habitat: sec.habitat }));
              } catch {
                /* storage unavailable */
              }
            }}
            className="tap-44 inline-flex items-center font-bold text-gold-300 underline underline-offset-2"
          >
            See {sec.label} cards in your Collection
          </Link>
        </p>
      )}

        </>
      )}

      <dialog
        ref={dialogRef}
        aria-label={sheet ? (sheet.status === 'collected' ? sheet.commonName : `Card ${sheet.cardNumber}`) : 'About this data'}
        onClose={() => setSheet(null)}
        onClick={(e) => { if (e.target === e.currentTarget) open(null); }}
        className="hx-sheet"
      >
        <div className="px-5 pt-3 pb-8 text-violet-100">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-violet-400/50" />
          {sheet ? (
            <>
              <div className="flex gap-3">
                <span className="flex h-24 w-24 shrink-0 items-end justify-center rounded-2xl border-2 border-violet-500/50 bg-plum-950/50 pb-1">
                  {sheet.status === 'collected' ? (
                    <span className="block w-20"><PlantSprite herbId={sheet.herbId} alt="" stage="flowering" fit frozen /></span>
                  ) : (
                    <PlantdexIcon name="locked" className="mb-6 text-4xl text-violet-300" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${sheet.status === 'collected' ? 'bg-gold-500 text-violet-deep' : 'bg-violet-700 text-white'}`}>
                    {sheet.status === 'collected' ? HABITAT_VIEW_COPY.collected : HABITAT_VIEW_COPY.notFound}
                  </span>
                  {sheet.status === 'collected' ? (
                    <>
                      <h3 className="font-display mt-1 text-2xl font-extrabold text-violet-50">{sheet.commonName}</h3>
                      <p className="font-botanical text-base text-violet-200 italic">{sheet.info.scientificName}</p>
                    </>
                  ) : (
                    <h3 className="font-display mt-1 text-2xl font-extrabold text-violet-50">Card {String(sheet.cardNumber).padStart(2, '0')}</h3>
                  )}
                </div>
              </div>
              <h4 className="mt-4 text-[0.72rem] font-extrabold tracking-[0.12em] uppercase">Usually found in</h4>
              <div className="mt-1 flex flex-wrap gap-2">
                {sheet.info.habitats.map((h) => (
                  <span key={h.id} className="rounded-full border border-violet-500/50 bg-plum-950/40 px-3 py-1 text-sm font-bold">{h.label}</span>
                ))}
              </div>
              {sheet.recorded && <p className="mt-3 font-bold">{sheet.recordedOccasionally ? HABITAT_VIEW_COPY.recordedOccasionally : HABITAT_VIEW_COPY.recorded}</p>}
              {note && sheet.recorded && (
                <p className="mt-2 rounded-xl border border-violet-500/40 bg-plum-950/40 px-3 py-2 text-xs leading-snug">
                  {RECORDED_COPY.sheetNotice}{' '}
                  <button type="button" onClick={() => setSheet(null)} className="tap-44 font-bold underline">About this data</button>
                </p>
              )}
              {sheet.status === 'collected' ? (
                <Link href={sheet.info.cardHref} className="rh-btn mt-4">Open card</Link>
              ) : (
                <Link href="/scan" className="rh-btn mt-4">Scan a plant to find it</Link>
              )}
            </>
          ) : (
            <>
              <h3 className="font-display text-2xl font-extrabold text-violet-50">About this data</h3>
              <dl className="mt-3 space-y-2 text-sm leading-snug">
                <div><dt className="font-extrabold text-gold-300">Regional records</dt><dd>Plants recorded somewhere in a region or state. A record is not a promise a plant grows where you stand, and no record is not proof a plant is absent.</dd></div>
                <div><dt className="font-extrabold text-gold-300">Regions</dt><dd>Ten ecological regions, any number at once. A plant recorded in two of your regions is listed and counted once. Choosing regions only changes what is listed: it never blocks a find, and it never changes a card you hold.</dd></div>
                <div><dt className="font-extrabold text-gold-300">Typical habitats</dt><dd>Where a plant usually grows, from Plantdex&apos;s habitat classes for the deck. A plant can fit more than one.</dd></div>
                <div><dt className="font-extrabold text-gold-300">Your sightings</dt><dd>Collected means you found that card yourself. It is the only part of this screen that comes from you.</dd></div>
              </dl>
              <p className="mt-3 rounded-xl border border-violet-500/40 bg-plum-950/40 px-3 py-2 text-xs leading-snug">{note}</p>
              <button type="button" onClick={() => open(null)} className="rh-btn rh-btn--ghost mt-4">Got it</button>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
