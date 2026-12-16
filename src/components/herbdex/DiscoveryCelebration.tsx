'use client';

import '@/components/scan/restore-lane2.css';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { DiscoveryResult, Herb } from '@/lib/types';
import { getAchievement } from '@/lib/achievements';
import { progressFromXp } from '@/lib/progression';
import { tracksMastery } from '@/lib/mastery';
import { assetPath } from '@/lib/asset-path';
import { MysteryCard } from './MysteryCard';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { PixelIsland } from '../game/PixelIsland';
import { hasSprite } from '@/lib/plant-sprites';
import { Insignia } from '../ui/Insignia';
import { useQuestOrigin } from '../quests/useActiveQuest';
import { backToTrailHref, questAdvance, trailName } from '@/lib/quest-entry';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { CountUp } from './CountUp';
import { haptic } from '@/lib/haptics';
import { slotsCrossedBetween } from '@/lib/field-cards';
import { FIELD_FRAMES } from '@/lib/field-frames';
import { consumeJustUnlocked } from '@/lib/unlocked-field-cards';
import { levelUpId } from '@/lib/earned-moments';
import { markAnnounced } from '@/lib/earned-moments-store';
import { useHerbdex } from '@/state/HerbdexProvider';
import { overallProgress } from '@/lib/collection-progress';
import { REVEAL_BEATS, type RevealPhase } from '@/lib/card-reveal-beats';
import { cardTopHref, plantingHref } from '@/lib/planting';

/**
 * The discovery celebration: reveal, reward, progress.
 *
 * Sequenced deliberately rather than firing everything at once — the card flips first,
 * then the XP lands, then the bar moves. Each beat is short; the whole thing is under a
 * second and a half, and a single `revealed` flag drives all of it so reduced-motion
 * users simply start at the end state.
 *
 * `xpAfter` is the player's total *after* the discovery, so the value before it is
 * `xpAfter - xpAwarded`. That is what makes the bar and the number animate from the real
 * previous state rather than from zero.
 */
export interface CelebrationNext {
  /** Where the primary control goes. */
  href: string;
  /** Its label, e.g. "Open its card". */
  label: string;
  /** The dismiss control's label — "Keep looking around" is the card page's own phrasing. */
  dismissLabel: string;
  /** Fired on navigation, for the caller's own analytics goal. */
  onNavigate?: () => void;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function DiscoveryCelebration({
  herb,
  result,
  xpAfter,
  bonusXp = 0,
  onClose,
  next,
  preview,
}: {
  herb: Herb;
  result: DiscoveryResult;
  xpAfter: number;
  /** XP paid by the server for this find beyond the card's own (a Card of the Day capture). It moves the bar, the level and any Field Card threshold exactly like the card's XP. */
  bonusXp?: number;
  onClose: () => void;
  /**
   * THE FOOTER IS THE ONLY PART OF THIS COMPONENT THAT BELONGS TO ONE PAGE.
   *
   * Everything above — the flip, the counting XP, the level bar, the achievement rows — is
   * the discovery itself and is identical wherever a discovery happens. The footer is not:
   * its default primary control scrolls to `#card-mastery`, an element that exists on a
   * plant page and NOWHERE ELSE. Mounting this on /scan unchanged would ship the loudest
   * button on the dialog pointing at nothing, which is precisely the class of bug this file
   * already records fixing twice (a stage offered by a surface the reducer refuses).
   *
   * So a caller on another screen passes its own onward step. Omitted, the card page's
   * behaviour is byte-for-byte what it was. The reward body stays ONE implementation, which
   * is the whole reason this is a prop rather than a second celebration component free to
   * drift from this one.
   */
  next?: CelebrationNext;
  /**
   * PREVIEW MODE: the same card reveal, with nothing recorded. Used by the guest "Reveal card" moment, where a signed-out
   * player sees what a collected card looks like. It shows no XP, level, achievement, companion or garden line, calls no
   * store or reducer, and its final screen is labelled "Card preview". The caller passes a zero result and `xpAfter` 0.
   */
  preview?: { startHref: string; startLabel: string; exploreLabel: string; line: string; onStart?: () => void };
}) {
  /*
   * THE REVEAL IS `card-reveal-beats.ts`'s FOUR BEATS. Reduced motion lands DIRECTLY on the end state at mount,
   * the identical result a Skip produces. This component only mounts after an authoritative award, so nothing
   * here can play for a refusal, a held card or a library lookup.
   */
  const direct = prefersReducedMotion();
  const [phase, setPhase] = useState<RevealPhase>(direct ? 'done' : 'focus');
  const [revealed, setRevealed] = useState(direct);

  /**
   * SKIP: LAND THE WHOLE SEQUENCE NOW.
   *
   * The reveal is about a second and a half, which is right the first time and wrong the
   * twentieth — and a player who has just found three plants on one walk sees it three
   * times. So every beat is skippable, and skipping means arriving at the END STATE rather
   * than closing the dialog: the XP, the level bar and the achievement rows are the
   * information somebody came for, and a skip that threw them away would make the control
   * a punishment for being in a hurry.
   *
   * IT IS NOT HIDDEN UNDER REDUCED MOTION, which is worth stating because it looks like it
   * should be. That preference collapses CSS durations; the bar phases here are setTimeout
   * and are untouched by it — the old face-down hold recorded the same asymmetry. So a
   * reduced-motion player still waits out the 700ms and 1500ms beats, and is arguably the
   * player who most wants a way past them.
   */
  const [skipped, setSkipped] = useState(direct);
  /** The companion can be tapped to turn around (a mirror turn, view only; it records nothing). */
  const [turned, setTurned] = useState(false);

  const xpBefore = xpAfter - result.xpAwarded - bonusXp;
  const before = progressFromXp(xpBefore);
  const after = progressFromXp(xpAfter);
  const leveledUp = after.level > before.level;

  /**
   * FIELD CARDS UNLOCKED BY THIS DISCOVERY, DERIVED RATHER THAN SUBSCRIBED TO.
   *
   * This closes a real gap. `recordUnlocks` runs in `HerbdexProvider`, which wraps every
   * page, so a crossing was RECORDED wherever it happened — but `justUnlocked` is read by
   * the old Field Research panel, which has since been removed. This celebration is now
   * the one place a crossing is announced, at the moment it happens.
   *
   * `slotsCrossedBetween` is a set difference over XP, which is why there is nothing to
   * invalidate: a repeat discovery awards nothing so the difference is empty, and a card
   * earned last week sits below `xpBefore`. See the argument in `field-cards.ts`.
   */
  const unlockedNow = slotsCrossedBetween(xpBefore, xpAfter);

  /**
   * IS THIS THE PLAYER'S VERY FIRST DISCOVERY? DERIVED FROM THE AWARD, NOT COUNTED.
   *
   * `first-find` is a pure predicate — `discoveredCount(state) >= 1` — so it appears in
   * `newAchievementIds` exactly once in an account's life, on the discovery that took the
   * count from nothing to one. That makes it a better answer than counting discoveries here
   * would be: the reducer has already decided, idempotently, and a repeat or a re-render
   * cannot put it back in the list.
   *
   * So there is no new state, no flag and no "has seen the first-run celebration" record.
   * The one-time-ness is a property of the achievement, which was already write-once and
   * already synced.
   */
  const firstDiscovery = result.newAchievementIds.includes('first-find');

  /*
   * FIRST FIND LEADS THE ROWS WHEN IT IS THE FIRST FIND.
   *
   * A first discovery can legitimately unlock several achievements at once — a habitat badge,
   * a season badge — and the reducer returns them in its own order, so `first-find` could
   * appear third in a list of four on the one occasion it is the headline. Moved to the front
   * for that one discovery only; every other celebration keeps the reducer's order untouched.
   *
   * A copy, not a sort in place: `result` belongs to the caller and the reducer's arrays are
   * read elsewhere.
   */
  const achievementIds = firstDiscovery
    ? [...result.newAchievementIds].sort((left, right) =>
        left === 'first-find' ? -1 : right === 'first-find' ? 1 : 0,
      )
    : result.newAchievementIds;

  /*
   * The frame that first find unlocks. Read from `FIELD_FRAMES` rather than named here,
   * because the cosmetic's own `condition` sentence is what the cabinet prints and a second
   * copy of it in this dialog would be free to promise something else.
   *
   * IT IS A PROFILE COSMETIC AND TOUCHES NO CARD'S RARITY. Frames are chosen in the profile
   * and drawn around an avatar; `rarity` is printed on the card itself and is read by the
   * aura, the badge and the foil. Nothing here goes near it.
   */
  const firstFrame = firstDiscovery
    ? (FIELD_FRAMES.find((entry) => entry.id === 'amber-ring') ?? null)
    : null;

  /*
   * AND TELL THE RESEARCH PANEL IT HAS BEEN SAID. Without this, a player who saw the card
   * here and then walked over to /herbdex/research in the same session would be told again
   * — one event, two announcements, which is the thing `justUnlocked` exists to prevent.
   * Only the pending reveal is consumed; the written record is untouched, so the card stays
   * in the quiet `Unlocked` row and the profile's held strip for good.
   *
   * DEFERRED BY A TIMEOUT, AND THAT IS NOT A HACK. React runs a CHILD's effects before its
   * parent's, and the parent here is the provider whose effect calls `recordUnlocks` and
   * sets the flag. Consuming on mount would therefore run first and find nothing, and the
   * flag would be set immediately afterwards. A zero timeout lands after the whole commit's
   * effects, which is exactly the ordering this needs. If it somehow still ran early the
   * consume is a no-op and the behaviour degrades to what it is today.
   */
  const unlockedKey = unlockedNow.map((slot) => slot.ordinal).join(',');

  useEffect(() => {
    if (!unlockedKey) return;
    const ordinals = unlockedKey.split(',').map(Number);
    const timer = setTimeout(() => consumeJustUnlocked(ordinals), 0);
    return () => clearTimeout(timer);
  }, [unlockedKey]);


  // On a level-up the bar would otherwise animate *backwards* (say 92% -> 8%). Fill the old level to 100%
  // first, then swap to the new level and fill from empty. It starts when the rewards are ON SCREEN, not
  // when the dialog mounts, because the rewards are no longer on the first stage.
  const finalBarPhase = leveledUp ? 'newLevel' : 'filling';
  const [barPhase, setBarPhase] = useState<'start' | 'filling' | 'newLevel'>(direct ? finalBarPhase : 'start');

  useEffect(() => {
    // Skipping has already written every end state, so re-arming the timers would animate
    // the sequence a second time over the top of its own conclusion.
    if (skipped) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    /*
       HAPTICS RIDE THE BEATS THAT ALREADY EXIST — the turn, and the level-up — rather than
       adding any of their own. Two in a celebration is the ceiling. `haptic()` is a no-op wherever
       there is no engine. Deliberately NOT fired on skip.
    */
    timers.push(
      setTimeout(() => {
        setPhase('turn');
        setRevealed(true);
        if (leveledUp) haptic('success');
        else haptic('tap');
      }, REVEAL_BEATS.turn.from),
    );
    timers.push(setTimeout(() => setPhase('pop'), REVEAL_BEATS.pop.from));
    timers.push(setTimeout(() => setPhase('settle'), REVEAL_BEATS.settle.from));
    timers.push(setTimeout(() => setPhase('done'), REVEAL_BEATS.settle.to));
    return () => timers.forEach(clearTimeout);
  }, [leveledUp, skipped]);

  const { state: herbdexState, stageOf, ready } = useHerbdex();
  // Opened from the Georgia trail? Then the reward may say what the trail gained (only when it did) and offers the way back.
  const questOrigin = useQuestOrigin();
  const questLine = questOrigin && result.awarded ? questAdvance(herbdexState.discoveries, herb.id, questOrigin.trailId)?.line ?? null : null;
  // Across every collectible card, so finding an expansion card moves the count it is shown against.
  const { discovered: discoveredCount, total: collectibleTotal } = overallProgress(herbdexState);
  const inGarden = tracksMastery(herb.id);
  const companion = inGarden ? (hasSprite(herb.id) ? 'sprite' : 'soon') : null;
  const currentStage = ready ? stageOf(herb.id) : null;
  const unlearned = inGarden && (currentStage === null || currentStage === 'discovered');

  /*
   * THE SEQUENCE IS DERIVED FROM WHAT WAS REALLY RECORDED. A stage exists only if it has something true
   * to show; there are no empty pages. `result` is the reducer's own answer, handed in already computed,
   * and nothing below calls a store or a reducer, so going back, skipping, closing and reopening can
   * never award anything a second time.
   *
   *   FIRST EVER find  -> card, companion, rewards, continue  (the full, memorable sequence)
   *   later finds      -> card (companion and a compact reward line beneath it), continue; the
   *                       rewards get their own stage only when there is a lot of them
   */
  const hasRewards =
    result.xpAwarded > 0 || bonusXp > 0 || achievementIds.length > 0 || unlockedNow.length > 0 || !!firstFrame || leveledUp;
  const heavyRewards = achievementIds.length > 0 || unlockedNow.length > 0 || !!firstFrame;
  type Step = 'card' | 'companion' | 'rewards' | 'continue';
  const steps: Step[] = firstDiscovery
    ? ['card', ...(companion ? (['companion'] as Step[]) : []), ...(hasRewards ? (['rewards'] as Step[]) : []), 'continue']
    : ['card', ...(hasRewards && heavyRewards ? (['rewards'] as Step[]) : []), 'continue'];
  const [stepIndex, setStepIndex] = useState(0);
  const step = steps[Math.min(stepIndex, steps.length - 1)]!;
  const last = step === 'continue';
  const compactRewards = !firstDiscovery && hasRewards && !heavyRewards;
  const compactCompanion = !firstDiscovery && !!companion && !preview;
  const rewardsOnScreen = step === 'rewards' || (step === 'card' && compactRewards);

  useEffect(() => {
    // `skipped` and `direct` have already written the end state (the initial state, or skipToEnd / advance).
    if (!rewardsOnScreen || barPhase === finalBarPhase || skipped) return;
    const timer = setTimeout(() => setBarPhase(finalBarPhase), 60);
    return () => clearTimeout(timer);
  }, [rewardsOnScreen, barPhase, finalBarPhase, skipped]);

  const bodyRef = useRef<HTMLDivElement>(null);
  // Whether the body has to scroll. Only then does the grouped footer need a backing, so scrolled content never runs under the button.
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const node = bodyRef.current;
    if (!node) return;
    const measure = () => setScrolls(node.scrollHeight > node.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [step]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    // Entering a new stage starts at the top and moves focus to its heading (not on the very first mount,
    // so the dialog's own initial focus is left alone).
    bodyRef.current?.scrollTo?.(0, 0);
    if (firstRender.current) {
      firstRender.current = false;
      // Opening focus goes to the one primary action rather than to Skip, which is first in reading order.
      document.querySelector<HTMLElement>('[data-celebration-primary]')?.focus({ preventScroll: true });
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const atSettle = phase === 'settle' || phase === 'done';

  function skipToEnd() {
    setSkipped(true);
    setPhase('done');
    setRevealed(true);
    setBarPhase(finalBarPhase);
    setStepIndex(steps.length - 1);
  }
  function advance() {
    // Moving on from the card before it has turned lands it face up rather than leaving it half-flipped.
    if (step === 'card' && !revealed) {
      setSkipped(true);
      setPhase('done');
      setRevealed(true);
      setBarPhase(finalBarPhase);
    }
    setStepIndex((index) => Math.min(index + 1, steps.length - 1));
  }

  const shownLevel = leveledUp && barPhase !== 'newLevel' ? before : after;

  /*
   * THE SHARED EARNED-MOMENT CARD MUST NOT REPEAT A LEVEL THIS DIALOG ALREADY SAID.
   * The dialog's own aria text names `after.level` from the first render, so both are written to the
   * announced ledger on mount and whenever the displayed level changes. `markAnnounced` also drops a
   * matching moment that is already queued.
   */
  const shownLevelNumber = shownLevel.level;
  const afterLevelNumber = after.level;
  useEffect(() => {
    if (preview) return; // a preview announces nothing and records nothing
    markAnnounced([levelUpId(shownLevelNumber), levelUpId(afterLevelNumber)]);
  }, [shownLevelNumber, afterLevelNumber, preview]);
  // The reveal is a full-screen moment: the shell's bottom navigation hides while it is open.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-reveal-open', 'true');
    return () => root.removeAttribute('data-reveal-open');
  }, []);
  const rawBarPct =
    barPhase === 'start'
      ? before.fraction * 100
      : leveledUp
        ? barPhase === 'filling'
          ? 100
          : after.fraction * 100
        : after.fraction * 100;
  // A bar that has just paid out never reads as empty: a find that lands exactly on a level floor shows a sliver, same as the scan page's bar.
  const barPct = xpAfter > 0 ? Math.max(rawBarPct, 3) : rawBarPct;

  /* ---- the pieces each stage is made of ---- */
  const levelBar = (
    <div className="pd-cel-level text-left" data-celebration-level="true">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-sm font-bold text-gold-300">
          Level {shownLevel.level} — {shownLevel.levelName}
        </p>
        <p aria-hidden="true" className="text-xs font-semibold text-violet-200 tabular-nums">
          {rewardsOnScreen && atSettle ? <CountUp from={xpBefore} to={xpAfter} durationMs={skipped ? 0 : 300} /> : xpBefore.toLocaleString()}
          {after.nextLevelXp !== null && <span className="text-violet-400"> / {after.nextLevelXp.toLocaleString()}</span>} XP
        </p>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-plum-950/70 ring-1 ring-violet-700/60">
        <div
          className="h-full rounded-full bg-gradient-to-r from-gold-500 to-pink-accent transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${barPct}%` }}
        />
      </div>
      {leveledUp && barPhase === 'newLevel' && (
        <p className="animate-rise-in mt-2 text-xs font-bold text-gold-400">
          <PlantdexIcon name="sprout" className="text-xs" /> Level up — you are now {after.levelName}
        </p>
      )}
    </div>
  );

  const xpFigure =
    result.xpAwarded > 0 ? (
      <p aria-hidden="true" className="text-2xl font-bold text-gold-400 tabular-nums">
        {rewardsOnScreen && atSettle ? (
          <CountUp from={0} to={result.xpAwarded} prefix="+" durationMs={skipped ? 0 : 300} />
        ) : (
          <span className="invisible">+{result.xpAwarded}</span>
        )}{' '}
        XP
      </p>
    ) : null;

  const cardFlip = (
    <div className="flip-scene pd-cel-card pd-px-corners relative mx-auto" data-celebration-card="true">
      {/*
        A FULL REVOLUTION HERE, A HALF TURN EVERYWHERE ELSE. `flip-card-spin` takes the card round once
        before it lands face up (540deg), which is the flourish this one moment earns. `flip-card-instant`
        zeroes the turn on a skip.
      */}
      <div className={`flip-card flip-card-spin ${skipped ? 'flip-card-instant' : ''} ${revealed ? 'flip-card-revealed' : ''}`}>
        <div className="aspect-[356/576] w-full" />
        <div className="flip-face shadow-card">
          {/* The silhouette performs during the hold: the plant's own gesture, in shadow, nothing given away. */}
          <MysteryCard herb={herb} animated />
          <span className="flip-shade flip-shade-front" aria-hidden="true" />
        </div>
        <div className="flip-face flip-face-back animate-sheen shadow-card-lift">
          <Image
            src={assetPath(herb.image)}
            alt={`Plantdex card ${herb.cardNumber}: ${herb.commonName} (${herb.scientificName})`}
            width={800}
            height={1295}
            priority
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );

  const companionArt =
    companion === 'sprite' ? (
      <PlantSprite herbId={herb.id} stage="sprout" alt="" fit once={!direct} frozen={direct} />
    ) : (
      <span aria-hidden="true" className="pd-cel-soon"><CompanionPlaceholder alt="" className="h-full w-full" /></span>
    );

  // From a scan (`next` given) a collected card goes straight to the Garden: the plant's own generated seed packet is tipped into its bed and the sprite
  // pops up, the same animation as the Seed Shelf's "Plant in garden". Reading and learning the card is the secondary step (and the Garden's own prompt).
  const plantFromScan = Boolean(next) && inGarden;
  const primaryHref = next ? (plantFromScan ? plantingHref(herb.id) : unlearned ? cardTopHref(herb.id) : next.href) : null;

  const previewFooter = preview ? (
    <div className="pd-cel-foot pd-cel-foot--grouped" data-celebration-destinations="true">
      {last ? (
        <>
          <Link href={preview.startHref} onClick={preview.onStart} data-celebration-primary="continue" className="ff-btn ff-btn--reward ff-btn--block">
            {preview.startLabel} &rarr;
          </Link>
          <div className="pd-cel-secondary" data-celebration-secondary="true">
            <button type="button" onClick={onClose} className="pd-cel-quiet">
              {preview.exploreLabel}
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={advance} data-celebration-primary="next" className="ff-btn ff-btn--primary ff-btn--block">
          Next
        </button>
      )}
    </div>
  ) : null;

  const footer = previewFooter ?? (
      <div className={`pd-cel-foot ${last ? 'pd-cel-foot--grouped' : ''}`} data-scrolls={last && scrolls ? 'true' : undefined} data-celebration-destinations="true">
        {!last && (
          <button type="button" onClick={advance} data-celebration-primary="next" className="ff-btn ff-btn--primary ff-btn--block">
            Next
          </button>
        )}
        {last && (
          <>
            {next ? (
              <Link
                href={primaryHref ?? next.href}
                onClick={next.onNavigate}
                data-celebration-primary="continue"
                className="ff-btn ff-btn--reward ff-btn--block"
              >
                {plantFromScan ? 'Plant it in your garden' : unlearned ? 'Learn my new card' : next.label} &rarr;
              </Link>
            ) : unlearned ? (
              <Link
                href={cardTopHref(herb.id)}
                onClick={onClose}
                data-celebration-primary="continue"
                className="ff-btn ff-btn--reward ff-btn--block"
              >
                Learn my new card &rarr;
              </Link>
            ) : (
              <button type="button" data-celebration-primary="continue" onClick={onClose} className="ff-btn ff-btn--reward ff-btn--block">
                Keep exploring
              </button>
            )}
            {/* Only destinations that are not the primary: with "Keep exploring" as the primary there is no second "Keep exploring". */}
            {(inGarden || next || unlearned || questOrigin) && (
              <div className="pd-cel-secondary" data-celebration-secondary="true">
                {inGarden && !plantFromScan && (
                  <Link href={plantingHref(herb.id)} onClick={onClose} className="pd-cel-quiet" data-celebration-plant="true">
                    Plant in garden
                  </Link>
                )}
                {plantFromScan && unlearned && (
                  <Link href={cardTopHref(herb.id)} onClick={next?.onNavigate} className="pd-cel-quiet" data-celebration-learn="true">
                    Learn my new card
                  </Link>
                )}
                {questOrigin ? (
                  <Link href={backToTrailHref(questOrigin)} onClick={onClose} className="pd-cel-quiet" data-celebration-quest-back="true">
                    Back to the trail
                  </Link>
                ) : (
                  (next || unlearned) && (
                    <button type="button" onClick={onClose} className="pd-cel-quiet">
                      {next ? next.dismissLabel : 'Keep exploring'}
                    </button>
                  )
                )}
              </div>
            )}
          </>
        )}
      </div>
  );

  return (
    <div className="ff-celebrate d2-reveal pd-cel text-center" data-celebration-step={step} data-celebration-first={firstDiscovery ? 'true' : 'false'}>
      <span aria-hidden="true" className="d2-spark" style={{ top: '16%', left: '14%' }} />
      <span aria-hidden="true" className="d2-spark" style={{ top: '30%', right: '10%' }} />
      <span aria-hidden="true" className="d2-spark" style={{ top: '46%', left: '8%' }} />
      <span aria-hidden="true" className="d2-spark" style={{ top: '12%', right: '28%' }} />

      {/* One polite announcement covering the whole outcome, rather than one per stage. */}
      <p className="sr-only" role="status">
        {preview ? `${herb.commonName} card preview. Nothing was added to a collection.` : `${herb.commonName} discovered. ${result.xpAwarded} XP earned. Level ${after.level}, ${after.levelName}.`}
        {leveledUp ? ` Level up from ${before.level}.` : ''}
        {result.newAchievementIds.length > 0
          ? ` Achievement unlocked: ${achievementIds.map((id) => getAchievement(id)?.name ?? id).join(', ')}.`
          : ''}
        {firstFrame ? ` Card frame unlocked: ${firstFrame.name}.` : ''}
      </p>

      {/* Header: progress dots, Skip, Close. In the flow, so it can never collide with the dialog's own padding. */}
      <div className="pd-cel-head">
        <ol className="pd-cel-dots" aria-label={`Step ${Math.min(stepIndex, steps.length - 1) + 1} of ${steps.length}`}>
          {steps.map((name, index) => (
            <li key={name} aria-current={index === stepIndex ? 'step' : undefined} data-done={index <= stepIndex ? 'true' : 'false'} />
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-1">
          {!last && (
            <button
              type="button"
              onClick={skipToEnd}
              className="min-h-11 rounded px-2 text-xs font-bold tracking-[0.1em] text-violet-300 uppercase transition-colors hover:text-violet-100 focus-visible:text-violet-100"
            >
              Skip
              <span className="sr-only"> to the end and keep everything you earned</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            data-celebration-close="true"
            className="flex h-11 w-11 items-center justify-center rounded-full text-lg font-extrabold text-violet-200 hover:bg-violet-600/30"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      </div>

      <div ref={bodyRef} className="pd-cel-body" key={step}>
        <div className={last ? 'pd-cel-group' : 'contents'}>
        {step === 'card' && (
          <section className="pd-cel-stage" aria-labelledby="celebrate-title">
            {firstDiscovery ? (
              <p className="font-display text-xl leading-tight font-bold text-gold-plate">Your Herbalist Journey Begins!</p>
            ) : (
              <p className="text-xs font-bold tracking-[0.2em] text-violet-300 uppercase">
                {preview ? 'Card preview' : inGarden ? 'New card collected' : 'New card found'}
              </p>
            )}
            <h2 id="celebrate-title" ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold text-gold-plate outline-none">
              {herb.commonName}
              <span className="ml-2 text-sm font-semibold text-violet-300">#{String(herb.cardNumber).padStart(2, '0')}</span>
            </h2>
            <p className="font-botanical text-sm text-violet-300 italic">{herb.scientificName}</p>
            <div className="mt-3">{cardFlip}</div>
            {!inGarden && !preview && (
              <p className="mt-2 text-xs text-violet-200">A Field Card pays no XP. The record is that you found it.</p>
            )}
            {compactCompanion && (
              <p className="pd-cel-chip mt-3" data-celebration-companion-line="true">
                <span aria-hidden="true" className="pd-cel-chip-art">{companionArt}</span>
                {companion === 'sprite' ? `${herb.commonName} joined your Garden` : 'Companion coming soon'}
              </p>
            )}
            {compactRewards && (
              <div className="mt-2 space-y-2">
                {xpFigure}
                {levelBar}
              </div>
            )}
          </section>
        )}

        {step === 'companion' && (
          <section className="pd-cel-stage" aria-labelledby="celebrate-companion">
            <p className="text-xs font-bold tracking-[0.2em] text-violet-300 uppercase">New friend</p>
            <h2 id="celebrate-companion" ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold text-gold-plate outline-none">
              Meet your companion
            </h2>
            <div className="pd-cel-island mt-4" data-celebration-companion="true">
              <span aria-hidden="true" className="pd-cel-glow" />
              <span className="pd-cel-companion">
                {companion === 'sprite' ? (
                  <button
                    type="button"
                    className="pd-cel-turn"
                    data-turned={turned ? 'true' : 'false'}
                    onClick={() => setTurned((value) => !value)}
                    aria-pressed={turned}
                    aria-label={`Turn ${herb.commonName} around`}
                    data-celebration-turn="true"
                  >
                    {companionArt}
                  </button>
                ) : (
                  companionArt
                )}
              </span>
              <PixelIsland className="pd-cel-isle relative z-0" />
            </div>
            {companion === 'sprite' && <p className="mt-2 text-xs text-violet-300">Tap your plant to turn it around.</p>}
            <p className="mt-3 text-sm font-semibold text-violet-100">
              {companion === 'sprite'
                ? `${herb.commonName} joined your Garden.`
                : `${herb.commonName} is in your collection. Its companion is coming soon.`}
            </p>
            {companion === 'sprite' && ready && (
              <p className="mt-1 text-xs font-semibold text-violet-200 tabular-nums">
                {/* A card that "joined your Garden" is planted by definition: never print a count that excludes it. */}
                {Math.max(discoveredCount, 1)} of {collectibleTotal} planted
              </p>
            )}
          </section>
        )}

        {step === 'rewards' && (
          <section className="pd-cel-stage" aria-labelledby="celebrate-rewards">
            <h2 id="celebrate-rewards" ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold text-gold-plate outline-none">
              What you earned
            </h2>
            <div className="mt-3 space-y-3">
              {xpFigure}
              {levelBar}
            </div>

            {achievementIds.length > 0 && (
              <ul className="pd-cel-insignia mt-4" aria-label="Achievements unlocked">
                {achievementIds.map((id) => {
                  const achievement = getAchievement(id);
                  if (!achievement) return null;
                  return (
                    <li key={id} className="animate-toast-in">
                      <Insignia id={achievement.id} earned size="sm" />
                      <span className="mt-1 block text-xs leading-tight font-bold text-gold-300">{achievement.name}</span>
                      <span className="sr-only">Achievement unlocked — {achievement.name}. {achievement.description}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* A Field Card this find unlocked is announced on its own screen right after this one closes (EarnedMomentHost), not as a line in here. */}

            {/* A profile cosmetic with the existing equip action; never equipped automatically. */}
            {firstFrame && (
              <div className="animate-toast-in ff-notice ff-notice--earned mt-3 flex items-center gap-3 text-left">
                <span aria-hidden="true" className={`h-8 w-8 shrink-0 rounded-full ${firstFrame.ring}`} />
                <span className="min-w-0">
                  <p className="text-sm font-bold text-gold-300">Card frame unlocked — {firstFrame.name}</p>
                  <p className="text-xs text-violet-200">Wear it on your profile. It changes no card&rsquo;s rarity.</p>
                  <Link href="/profile" className="tap-44 inline-flex items-center text-xs font-bold text-gold-300 underline underline-offset-2 hover:text-gold-200">
                    Wear {firstFrame.name}
                  </Link>
                </span>
              </div>
            )}
          </section>
        )}

        {step === 'continue' && (
          <section className="pd-cel-stage pd-cel-final" aria-labelledby="celebrate-continue" data-celebration-final={inGarden ? 'collectible' : 'field-card'}>
            <h2 id="celebrate-continue" ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold text-gold-plate outline-none">
              {preview ? herb.commonName : `${herb.commonName} ${inGarden ? 'is yours' : 'recorded'}`}
            </h2>
            {preview && (
              <p className="pd-cel-label" data-celebration-label="preview">
                <span aria-hidden="true" />
                Card preview
                <span aria-hidden="true" />
              </p>
            )}
            {!inGarden && !preview && (
              <p className="pd-cel-label" data-celebration-label="field-card">
                <span aria-hidden="true" />
                Field Card
                <span aria-hidden="true" />
              </p>
            )}
            {/* The earned card is the focal point; the Garden seedling, when one was awarded, is a smaller accent beside it. */}
            <div className={`pd-cel-reward ${inGarden ? '' : 'pd-cel-reward--small'}`} data-celebration-art="true">
              <Image
                src={assetPath(herb.image)}
                alt={`Plantdex card ${herb.cardNumber}: ${herb.commonName} (${herb.scientificName})`}
                width={800}
                height={1295}
                className="pd-cel-reward-card shadow-card-lift"
              />
              {inGarden && !preview && companion === 'sprite' && (
                <span className="pd-cel-reward-sprite" data-celebration-sprite="true">
                  <div className="pd-cel-island pd-cel-island--small mt-3" aria-hidden="true">
                    <span className="pd-cel-companion">{companionArt}</span>
                    <PixelIsland className="pd-cel-isle relative z-0" />
                  </div>
                </span>
              )}
            </div>
            <p className="mt-3 text-sm font-semibold text-violet-100 tabular-nums" data-celebration-recap="true">
              {preview ? (
                <span data-celebration-changed="true">{preview.line}</span>
              ) : inGarden ? (
                <>
                  {result.xpAwarded > 0 ? `+${result.xpAwarded} XP · ` : ''}
                  <span aria-hidden="true">{discoveredCount} of {collectibleTotal} cards found</span>
                  <span className="sr-only" data-celebration-changed="true">
                    Collection {discoveredCount} of {collectibleTotal}
                  </span>
                  {leveledUp ? ` · Level ${after.level}` : ''}
                </>
              ) : (
                <span data-celebration-changed="true">Field sighting logged.</span>
              )}
            </p>
            {questLine && (
              <p className="mt-1 text-xs font-semibold text-violet-200" data-celebration-quest="true">
                {questOrigin ? trailName(questOrigin.trailId) : null}: <b className="text-[#FFE45C]">{questLine}</b>
              </p>
            )}
          </section>
        )}
        {last && footer}
        </div>
      </div>

      {!last && footer}
    </div>
  );
}
