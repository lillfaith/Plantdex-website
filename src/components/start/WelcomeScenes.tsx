'use client';

import '@/components/scan/restore-lane2.css';
import Link from 'next/link';
import type { ComponentType, ReactNode } from 'react';
import { PlantSprite } from '../PlantSprite';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { ProfileAvatar } from '../profile/ProfileAvatar';
import { spriteFor } from '@/lib/plant-sprites';
import type { GardenStage } from '@/lib/garden';
import { getAchievement } from '@/lib/achievements';
import { FIELD_FRAMES } from '@/lib/field-frames';
import { assetPath } from '@/lib/asset-path';
import { useAuth } from '@/state/AuthProvider';
import { signInHref } from '@/lib/scan-first-find';
import { WelcomeCards } from './WelcomeCards';
import { WelcomeRegion } from './WelcomeRegion';
import { WelcomeReminders } from './WelcomeReminders';
import { isNotificationWrapperBuild } from '@/lib/native-wrapper/native-notifications';

/**
 * The tour's scenes, in order. The ORIGINAL six pages in their original order (Welcome to Plantdex, Photograph. Check. Record.,
 * Collect the deck, Grow your garden, Meet the Field Board, Your First Find) plus ONE addition, the location page, which sits after
 * the Garden. "Collect the deck" is now the automatic card slideshow rather than the flip card. `docs/welcome-original-vs-current.md`
 * is the table. Each scene is drawn to fit a small phone. The shell only knows this list.
 *
 * Every scene is drawn to fit a 320x568 phone WITHOUT scrolling, and `welcome-tour.test.ts`
 * pins the class budget that keeps it so. None of them awards anything: the rewards on the
 * last scene are the ones a real first find already pays, read from their definitions.
 */

/** The creature that greets, and stands in for "the plant you found" on later scenes. */
const GREETER = 'taraxacum-officinale';

export interface SceneProps {
  /** True for somebody who already has discoveries, taking the tour on purpose. */
  readonly returning: boolean;
  readonly onLeave: () => void;
  /** Advance to the next scene. */
  readonly onNext: () => void;
  /** Close the intro and start the guided walkthrough of the real app. */
  readonly onTour: () => void;
  /** The walkthrough was already finished or skipped, so the intro stops offering it. */
  readonly tourDone: boolean;
}

export interface Scene {
  readonly id: string;
  readonly Component: ComponentType<SceneProps>;
  /** Only part of the iOS wrapper build (reminders are local notifications; the web has none). */
  readonly nativeOnly?: boolean;
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h2
      id="welcome-title"
      tabIndex={-1}
      className="font-display text-[1.7rem] leading-tight font-bold text-gold-plate"
      style={{ outline: 'none' }}
    >
      {children}
    </h2>
  );
}


/*
 * THE THREE GREETERS, SPACED BY WHAT YOU SEE RATHER THAN BY THEIR BOXES.
 *
 * Every sprite sits centred in a frame with a different amount of empty margin, so equal
 * boxes or equal gaps between boxes leave unequal gaps between the plants. Each manifest
 * entry carries the measured ink box of its resting frame; the margins below are solved so
 * the gap between one plant's ink and the next is the same, and the row is then shifted to
 * put the ink — not the boxes — at the centre.
 */
const GREETING_GAP = 10;
const GREETING_ROW = (() => {
  const plants = [
    { herbId: 'viola-sororia', width: 96, center: false },
    { herbId: GREETER, width: 144, center: true },
    { herbId: 'monarda-fistulosa', width: 96, center: false },
  ] as const;
  const ink = plants.map((plant) => {
    const box = spriteFor(plant.herbId, 'flowering')?.content;
    return { left: box?.left ?? 0, right: box?.right ?? 1 };
  });
  const items = plants.map((plant, index) => {
    const here = ink[index]!;
    const before = ink[index - 1];
    const previous = plants[index - 1];
    const marginLeft =
      before && previous
        ? GREETING_GAP - previous.width * (1 - before.right) - plant.width * here.left
        : 0;
    return { ...plant, marginLeft };
  });
  const last = plants.length - 1;
  const padLeft = plants[0].width * ink[0]!.left;
  const padRight = plants[last]!.width * (1 - ink[last]!.right);
  return { items, shift: (padRight - padLeft) / 2 };
})();

function Welcome({ onNext }: SceneProps) {
  return (
    <>
      <p className="text-[0.72rem] font-bold tracking-[0.28em] text-gold-300 uppercase">
        &#9670; A real-world adventure &#9670;
      </p>
      <div className="welcome-stage mx-auto mt-2">
        <span aria-hidden="true" className="welcome-mound" />
        <span aria-hidden="true" className="welcome-mote welcome-mote-a" />
        <span aria-hidden="true" className="welcome-mote welcome-mote-b" />
        <span aria-hidden="true" className="welcome-mote welcome-mote-c" />
        <div
          className="flex items-end"
          style={{ transform: `translateX(${GREETING_ROW.shift}px)` }}
        >
          {GREETING_ROW.items.map((item) => (
            <div
              key={item.herbId}
              className={`shrink-0 ${item.center ? 'welcome-greeter relative z-10' : ''}`}
              style={{ width: item.width, marginLeft: item.marginLeft }}
            >
              <PlantSprite herbId={item.herbId} stage="flowering" alt="" fit />
            </div>
          ))}
        </div>
      </div>
      <Title>Welcome to Plantdex</Title>
      <p aria-hidden="true" className="welcome-rule mx-auto mt-2" />
      <p className="mx-auto mt-2 max-w-[19rem] text-sm leading-relaxed text-violet-100">
        Nature as a game. Discover wild medicinal plants, collect cards, grow your garden, and
        unlock your environment&rsquo;s secrets.
      </p>
      {/* Focus lands here on open, not on Skip: Skip is the least useful first stop. */}
      <button
        autoFocus
        type="button"
        onClick={onNext}
        className="arcade-key mx-auto mt-5 inline-flex min-h-12 items-center justify-center rounded-full welcome-key px-8 text-sm font-bold tracking-wide uppercase transition-colors"
      >
        Start collecting
      </button>
    </>
  );
}

const SUGGESTIONS = ['Taraxacum officinale', 'Taraxacum campylodes', 'Leontodon hispidus'] as const;

function Discover({ onLeave }: SceneProps) {
  const { user } = useAuth();
  return (
    <>
      <Title>Photograph. Check. Record.</Title>
      <div
        aria-hidden="true"
        className="welcome-prop mx-auto mt-3 w-full max-w-[17rem] p-2.5 text-left"
      >
        <div className="welcome-photo relative mx-auto flex h-24 w-full items-end justify-center overflow-hidden">
          <span className="welcome-scan-line" />
          <div className="w-32">
            <PlantSprite herbId={GREETER} stage="flowering" alt="" fit />
          </div>
        </div>
        <ul className="mt-2 space-y-1">
          {SUGGESTIONS.map((name, index) => (
            <li
              key={name}
              className={`rounded border-l-4 px-2 py-1 text-xs italic ${
                index === 0
                  ? 'border-gold-500 bg-plum-700/50 font-bold text-violet-100'
                  : 'border-violet-600 text-violet-200'
              }`}
            >
              {name}
            </li>
          ))}
        </ul>
        <p className="welcome-key mt-2 rounded-full py-1.5 text-center text-[0.72rem] font-bold tracking-wide uppercase">
          Confirm this scan
        </p>
      </div>
      <p className="mx-auto mt-3 max-w-[19rem] text-sm leading-relaxed text-violet-100">
        Snap a plant, meet its possible match. No account needed to try.{' '}
        <strong className="text-gold-300">Identifying a plant is not finding it.</strong>
      </p>
      <Link
        href="/scan"
        onClick={onLeave}
        data-welcome-try-id="true"
        className="arcade-key mx-auto mt-3 inline-flex min-h-12 w-full max-w-[19rem] items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
      >
        Try plant ID
      </Link>
      {!user && (
        <Link
          href={signInHref()}
          onClick={onLeave}
          className="tap-44 inline-flex items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
        >
          Sign in to collect
        </Link>
      )}
    </>
  );
}


/*
 * GARDEN. Real sprites at the three growth stages, planted in a small bed. The columns say
 * what grows a plant, using the same mapping `garden.ts` draws: found, learned, mastered.
 */
const BED: readonly { stage: GardenStage; label: string; plants: readonly string[] }[] = [
  { stage: 'sprout', label: 'Found', plants: ['plantago-major', 'viola-sororia'] },
  { stage: 'growing', label: 'Learned', plants: ['trifolium-pratense', 'urtica-dioica'] },
  { stage: 'flowering', label: 'Mastered', plants: ['taraxacum-officinale', 'achillea-millefolium'] },
];

function Garden() {
  return (
    <>
      <Title>Grow your garden</Title>
      <div
        aria-hidden="true"
        className="welcome-bed mx-auto mt-3 grid w-full max-w-[19rem] grid-cols-3 gap-x-1 px-2 pt-2 pb-1"
        style={{ ['--bed-art' as string]: `url(${assetPath('/env/garden22-empty.png')})` }}
      >
        {BED.map((column) => (
          <div key={column.stage} className="flex flex-col items-center">
            {column.plants.map((herbId) => (
              <div key={herbId} className="w-16">
                <PlantSprite herbId={herbId} stage={column.stage} alt="" fit />
              </div>
            ))}
            <p className="mt-1 rounded bg-plum-950/75 px-1.5 text-[0.72rem] leading-tight font-bold text-violet-50">
              {column.label}
            </p>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-3 max-w-[19rem] text-sm leading-relaxed text-violet-100">
        Every plant you discover appears in your Garden. Learn its card to help it grow, master
        it to watch it bloom.
      </p>
    </>
  );
}

/**
 * FIELD BOARD. A spotlight, not a sign-up: it says what the board is, that joining is a choice
 * and that every score is self-reported, then shows where to find it. Static artwork only, so
 * no store, reducer or writer is reachable from here (`welcome-tour.test.ts` pins that), and
 * the one link leaves the tour the same way the last scene's links do.
 */
function Board({ onLeave }: SceneProps) {
  return (
    <>
      <Title>Meet the Field Board</Title>
      <div
        aria-hidden="true"
        className="welcome-prop mx-auto mt-3 flex w-full max-w-[19rem] items-center gap-3 px-4 py-3 text-left"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-500/15 text-3xl text-gold-300 ring-1 ring-gold-500/40">
          <PlantdexIcon name="trophy" />
        </span>
        <span>
          <span className="block text-sm font-bold text-gold-300">Field Board</span>
          <span className="block text-[0.72rem] leading-tight text-violet-300">
            Species found, with your own journal notes
          </span>
        </span>
      </div>
      <p className="mx-auto mt-3 max-w-[19rem] text-sm leading-relaxed text-violet-100">
        An optional leaderboard built from your field work. You only appear if you choose to
        join, and every score is self-reported and provisional.
      </p>
      <p className="mx-auto mt-2 max-w-[19rem] text-sm leading-relaxed text-violet-200">
        Find it any time from the trophy at the top of the screen or on your Collection page.
      </p>
      <Link
        href="/leaderboard"
        onClick={onLeave}
        className="tap-44 mt-1 inline-flex items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
      >
        Take a look now
      </Link>
    </>
  );
}

const EXPLORE_TILES = [
  { icon: 'journal', label: 'Field Journal', note: 'Your finds' },
  { icon: 'compass', label: 'Regional quests', note: 'Plants to seek' },
  { icon: 'trophy', label: 'Field Board', note: 'Opt in only' },
] as const;

function Explore({ returning, onLeave, onTour, tourDone }: SceneProps) {
  const badge = getAchievement('first-find');
  const amberRing = FIELD_FRAMES.find((entry) => entry.id === 'amber-ring');

  return (
    <>
      <ul className="grid grid-cols-3 gap-2">
        {EXPLORE_TILES.map((tile) => (
          <li
            key={tile.icon}
            className={`welcome-prop px-1 py-2 ${tile.icon === 'journal' ? 'welcome-journal' : ''}`}
          >
            <PlantdexIcon name={tile.icon} className="mx-auto text-2xl text-gold-300" />
            <p className="mt-1 text-[0.72rem] leading-tight font-bold text-violet-100">
              {tile.label}
            </p>
            <p className="text-[0.72rem] leading-tight text-violet-300">{tile.note}</p>
          </li>
        ))}
      </ul>

      <div className="welcome-quest mt-4 px-4 py-3">
        <p className="text-[0.72rem] font-bold tracking-[0.18em] text-gold-300 uppercase">
          {returning ? 'Keep exploring' : 'Your first quest'}
        </p>
        <Title>{returning ? 'Find something new' : 'Your First Find'}</Title>
        <p className="mt-1 text-sm leading-relaxed text-violet-100">
          Scan a plant with the in-app camera to unlock its card.
        </p>
        {!returning && badge && amberRing && (
          <div className="mt-3 flex items-center justify-center gap-4">
            <div className="text-center">
              <PlantdexIcon name="sprout" className="mx-auto text-3xl text-gold-400" />
              <p className="mt-1 text-[0.72rem] leading-tight font-bold text-gold-300">
                {badge.name}
                <br />
                badge
              </p>
            </div>
            <div className="text-center">
              <ProfileAvatar
                herbId={GREETER}
                herbName="Dandelion"
                frame={amberRing}
                size="sm"
              />
              <p className="mt-1 text-[0.72rem] leading-tight font-bold text-gold-300">
                {amberRing.name}
                <br />
                profile frame
              </p>
            </div>
          </div>
        )}
      </div>

      {/*
        THE INTRO HANDS OVER TO THE WALKTHROUGH. The tour of the real app is the next thing a new
        player is offered, so it takes the main key; scanning is one tap away beneath it, and is
        the main key again once the tour has been finished or skipped.
      */}
      {tourDone ? (
        <Link
          href="/scan"
          onClick={onLeave}
          className="arcade-key mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
        >
          {returning ? 'Go scan a plant' : 'Find my first plant'}
        </Link>
      ) : (
        <>
          <button
            type="button"
            onClick={onTour}
            className="arcade-key mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full welcome-key px-6 text-sm font-bold tracking-wide uppercase transition-colors"
          >
            Show me around
          </button>
          <Link
            href="/scan"
            onClick={onLeave}
            className="tap-44 mt-1 inline-flex items-center justify-center text-sm font-bold text-gold-300 underline-offset-2 hover:text-gold-200 hover:underline"
          >
            {returning ? 'Or go scan a plant' : 'Skip the tour and find my first plant'}
          </Link>
        </>
      )}
      <Link
        href="/herbdex"
        onClick={onLeave}
        className="tap-44 inline-flex items-center justify-center text-sm font-bold text-violet-200 underline-offset-2 hover:text-violet-100 hover:underline"
      >
        Or look around the deck first
      </Link>
    </>
  );
}

export const SCENES: readonly Scene[] = [
  { id: 'welcome', Component: Welcome },
  { id: 'cards', Component: WelcomeCards },
  { id: 'discover', Component: Discover },
  { id: 'garden', Component: Garden },
  { id: 'region', Component: WelcomeRegion },
  { id: 'reminders', Component: WelcomeReminders, nativeOnly: true },
  { id: 'board', Component: Board },
  { id: 'explore', Component: Explore },
];

/** The scenes this build shows: every scene, minus the native-only ones outside the iOS wrapper. The shell reads this list. */
export const ACTIVE_SCENES: readonly Scene[] = SCENES.filter((scene) => !scene.nativeOnly || isNotificationWrapperBuild());
